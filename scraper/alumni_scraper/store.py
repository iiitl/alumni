"""MongoDB access: the work queue, raw snapshots, run state, and the `alumni` collection.

Collections:
  scrape_queue        one document per LinkedIn profile to fetch, with the
                      spreadsheet rows it came from (private to the scraper)
  linkedin_snapshots  the raw data captured from each profile, kept so the
                      parser can be re-run without visiting LinkedIn again
  rejected_captures   the latest capture that was too incomplete to use, kept
                      apart so it never replaces a usable snapshot
  scraper_state       run lock, daily counters and rate-limit cooldown
  alumni              the parsed profiles the website reads
  users               the website's accounts. Only touched for a claimed profile:
                      read for the member's last edits and privacy, written when
                      LinkedIn's newer value replaces theirs (see upsert_alumni)
"""

from __future__ import annotations

import datetime as dt
import sys
from typing import Any, Dict, Iterable, Iterator, List, Optional

from pymongo import ASCENDING, MongoClient, ReturnDocument, UpdateOne
from pymongo.errors import DuplicateKeyError

from alumni_scraper.sources import SourceRow, degree_of, profile_url

QUEUED, DONE, FAILED, NOT_FOUND = "queued", "done", "failed", "not_found"
LOCK_ID = "run-lock"
RETRY_AFTER = dt.timedelta(hours=6)  # a failed profile waits this long before another try
# Fields a member can also edit on the website. On a claimed profile the newer
# one wins: LinkedIn's value replaces theirs only when it changed after their edit.
MEMBER_FIELDS = ("headline", "company", "city")


def utcnow() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def _aware(value: Optional[dt.datetime]) -> Optional[dt.datetime]:
    """Dates read back from MongoDB can come without a timezone; they are UTC."""
    if isinstance(value, dt.datetime) and value.tzinfo is None:
        return value.replace(tzinfo=dt.timezone.utc)
    return value


def _chunks(items: List[Any], size: int) -> Iterator[List[Any]]:
    for start in range(0, len(items), size):
        yield items[start:start + size]


def _merge_sources(existing: Iterable[Dict[str, Any]], new: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Merges spreadsheet rows, letting a re-imported row replace its older copy."""
    merged: Dict[tuple, Dict[str, Any]] = {}
    for source in list(existing) + list(new):
        merged[(source.get("file"), source.get("sheet"), source.get("row"))] = source
    return list(merged.values())


class Store:
    def __init__(self, db):
        self.db = db
        self.queue = db["scrape_queue"]
        self.snapshots = db["linkedin_snapshots"]
        self.rejected = db["rejected_captures"]
        self.state = db["scraper_state"]
        self.alumni = db["alumni"]
        self.users = db["users"]
        # A PhotoStore when R2 is configured (see photos.py).
        self.photos = None

    @classmethod
    def connect(cls, uri: str, db_name: Optional[str] = None) -> "Store":
        client = MongoClient(uri, appname="iiitl-alumni-scraper", tz_aware=True,
                             serverSelectionTimeoutMS=15000)
        db = client[db_name] if db_name else client.get_default_database(default="test")
        return cls(db)

    def ensure_indexes(self) -> None:
        # Sparse so alumni who join without a LinkedIn profile don't collide on null.
        self.alumni.create_index([("linkedinSlug", ASCENDING)], unique=True, sparse=True)
        self.queue.create_index([("state", ASCENDING), ("attempts", ASCENDING), ("createdAt", ASCENDING)])

    # ---- queue -------------------------------------------------------------

    def import_rows(self, rows: List[SourceRow], no_consent: Iterable[str] = ()) -> Dict[str, int]:
        """Queues consented rows. Anyone with a row that withholds consent is left out and forgotten."""
        # A profile can be listed under an old URL and a new one; withholding
        # consent under either one covers both.
        excluded = self._identities(sorted(set(no_consent)))
        by_slug: Dict[str, List[Dict[str, Any]]] = {}
        for row in rows:
            if row.slug not in excluded:
                by_slug.setdefault(row.slug, []).append(row.as_source())
        forgotten = self.forget(sorted(excluded)) if excluded else 0
        if not by_slug:
            return {"new": 0, "updated": 0, "forgotten": forgotten}

        existing = {
            doc["_id"]: doc.get("sources") or []
            for doc in self.queue.find({"_id": {"$in": list(by_slug)}}, {"sources": 1})
        }
        now = utcnow()
        ops = []
        for slug, sources in by_slug.items():
            merged = _merge_sources(existing.get(slug, []), sources)
            degree = next((d for d in (degree_of(s.get("program"), s.get("rollNo")) for s in merged) if d), None)
            update: Dict[str, Any] = {"$set": {"sources": merged, "degree": degree, "updatedAt": now}}
            if slug not in existing:
                update["$setOnInsert"] = {"url": profile_url(slug), "state": QUEUED, "attempts": 0, "createdAt": now}
            ops.append(UpdateOne({"_id": slug}, update, upsert=True))
        for chunk in _chunks(ops, 500):
            self.queue.bulk_write(chunk, ordered=False)
        new = sum(1 for slug in by_slug if slug not in existing)
        return {"new": new, "updated": len(by_slug) - new, "forgotten": forgotten}

    def _identities(self, slugs: List[str]) -> set:
        """The slugs plus every slug they are known to redirect to or from."""
        ids = set(slugs)
        if not ids:
            return ids
        for doc in self.queue.find(
                {"$or": [{"_id": {"$in": slugs}}, {"resolvedSlug": {"$in": slugs}}]}, {"resolvedSlug": 1}):
            ids.update([doc["_id"], doc.get("resolvedSlug")])
        for collection in (self.snapshots, self.rejected):
            for doc in collection.find(
                    {"$or": [{"_id": {"$in": slugs}}, {"requestedSlug": {"$in": slugs}}]}, {"requestedSlug": 1}):
                ids.update([doc["_id"], doc.get("requestedSlug")])
        ids.discard(None)
        return ids

    def forget(self, slugs: List[str]) -> int:
        """Removes people who withheld consent: queue entry, captures and (unless claimed) alumni record.

        Follows profile redirects, so the record stored under a profile's new URL
        goes too. Returns how many queue entries were removed.
        """
        ids = sorted(self._identities(slugs))
        if not ids:
            return 0
        claimed = set(self.alumni.distinct(
            "linkedinSlug", {"linkedinSlug": {"$in": ids}, "verificationStatus": "claimed"}))
        unclaimed = [slug for slug in ids if slug not in claimed]
        if self.photos is not None:
            self.photos.delete(unclaimed)
        elif self.alumni.count_documents({"linkedinSlug": {"$in": unclaimed}, "photoUrl": {"$type": "string"}}):
            print("Warning: photos of forgotten profiles are still in R2. Set the R2_* settings and run "
                  "`import` again to delete them.", file=sys.stderr)
        removed = self.queue.delete_many({"$or": [{"_id": {"$in": ids}}, {"resolvedSlug": {"$in": ids}}]})
        for collection in (self.snapshots, self.rejected):
            collection.delete_many({"$or": [{"_id": {"$in": ids}}, {"requestedSlug": {"$in": ids}}]})
        self.alumni.delete_many({"linkedinSlug": {"$in": ids}, "verificationStatus": {"$ne": "claimed"}})
        return removed.deleted_count

    def is_claimed(self, slug: str) -> bool:
        return self.alumni.count_documents({"linkedinSlug": slug, "verificationStatus": "claimed"}, limit=1) > 0

    def is_queued(self, slug: str) -> bool:
        """False once `import` has forgotten the profile (consent withdrawn)."""
        return self.queue.count_documents({"_id": slug}, limit=1) > 0

    def next_item(self, max_attempts: int, degrees: Optional[List[str]] = None,
                  retry_after: dt.timedelta = RETRY_AFTER) -> Optional[Dict[str, Any]]:
        """The next profile to fetch: never-tried ones first, then failures last tried `retry_after` ago."""
        query: Dict[str, Any] = {
            "$or": [{"state": QUEUED}, {"state": FAILED, "lastAttemptAt": {"$lt": utcnow() - retry_after}}],
            "attempts": {"$lt": max_attempts},
        }
        if degrees:
            query["degree"] = {"$in": degrees}
        return self.queue.find_one(
            query, sort=[("attempts", ASCENDING), ("createdAt", ASCENDING), ("_id", ASCENDING)])

    def mark_attempt(self, slug: str, day: str) -> None:
        now = utcnow()
        self.queue.update_one({"_id": slug}, {"$inc": {"attempts": 1}, "$set": {"lastAttemptAt": now}})
        self.state.update_one({"_id": f"daily:{day}"}, {"$inc": {"profiles": 1}}, upsert=True)

    def undo_attempt(self, slug: str) -> None:
        """For failures that weren't the profile's fault (session expired, rate limit)."""
        self.queue.update_one({"_id": slug, "attempts": {"$gt": 0}}, {"$inc": {"attempts": -1}})

    def mark_done(self, slug: str, resolved_slug: str) -> None:
        self.queue.update_one({"_id": slug}, {"$set": {
            "state": DONE, "resolvedSlug": resolved_slug, "doneAt": utcnow(), "lastError": None}})

    def mark_failed(self, slug: str, error: str) -> None:
        self.queue.update_one({"_id": slug}, {"$set": {"state": FAILED, "lastError": error[:500]}})

    def mark_not_found(self, slug: str, reason: str) -> None:
        self.queue.update_one({"_id": slug}, {"$set": {"state": NOT_FOUND, "lastError": reason[:500]}})

    def sources_for(self, requested_slug: str, resolved_slug: str) -> List[Dict[str, Any]]:
        sources: List[Dict[str, Any]] = []
        for doc in self.queue.find({"$or": [{"_id": requested_slug}, {"resolvedSlug": resolved_slug}]}):
            sources = _merge_sources(sources, doc.get("sources") or [])
        return sources

    def requeue(self, failed: bool = False, not_found: bool = False,
                older_than_days: Optional[int] = None, slugs: Optional[List[str]] = None) -> int:
        clauses = []
        if failed:
            clauses.append({"state": FAILED})
        if not_found:
            clauses.append({"state": NOT_FOUND})
        if older_than_days is not None:
            cutoff = utcnow() - dt.timedelta(days=older_than_days)
            clauses.append({"state": DONE, "doneAt": {"$lt": cutoff}})
        if slugs:
            clauses.append({"_id": {"$in": slugs}})
        if not clauses:
            return 0
        result = self.queue.update_many({"$or": clauses}, {"$set": {"state": QUEUED, "attempts": 0}})
        return result.modified_count

    # ---- snapshots and alumni ---------------------------------------------

    def save_snapshot(self, requested_slug: str, resolved_slug: str, raw: Dict[str, Any]) -> dt.datetime:
        fetched_at = utcnow()
        self.snapshots.replace_one(
            {"_id": resolved_slug},
            {"_id": resolved_slug, "requestedSlug": requested_slug, "fetchedAt": fetched_at, "raw": raw},
            upsert=True,
        )
        return fetched_at

    def save_rejected_capture(self, requested_slug: str, resolved_slug: str, raw: Dict[str, Any],
                              reason: str) -> None:
        """Keeps an unusable capture for debugging, without touching the last usable snapshot."""
        self.rejected.replace_one(
            {"_id": resolved_slug},
            {"_id": resolved_slug, "requestedSlug": requested_slug, "fetchedAt": utcnow(),
             "reason": reason, "raw": raw},
            upsert=True,
        )

    def iter_snapshots(self, slug: Optional[str] = None) -> Iterator[Dict[str, Any]]:
        query = {"_id": slug} if slug else {}
        return iter(self.snapshots.find(query))

    def upsert_alumni(self, slug: str, profile: Dict[str, Any], fetched_at: dt.datetime) -> str:
        """Writes a parsed profile.

        A profile with an IIITL education entry is approved here, so the website
        lists it without waiting for an admin; one without stays pending for an
        admin to check. Every fetch replaces the scraped fields of a pending,
        approved or rejected profile, so the website shows LinkedIn's latest.

        A claimed profile belongs to the alumnus. On it only the fields they can
        also edit on the website (MEMBER_FIELDS) follow LinkedIn, and only where
        LinkedIn's value changed after their last edit; the rest is left alone.
        """
        existing = self.alumni.find_one(
            {"linkedinSlug": slug},
            {"verificationStatus": 1, "autoApprovedAt": 1, "linkedin": 1, "linkedinChangedAt": 1, "company": 1})
        seen, changed_at = self._linkedin_seen(existing, profile, fetched_at)
        tracking = {"linkedin": seen, "linkedinChangedAt": changed_at, "linkedinFetchedAt": fetched_at}
        if existing and existing.get("verificationStatus") == "claimed":
            self._refresh_claimed(existing, profile, seen, changed_at, tracking)
            return "claimed"
        now = utcnow()
        fields = {
            **profile,
            **tracking,
            "linkedinSlug": slug,
            "linkedinUrl": profile_url(slug),
            "source": "linkedin",
            "updatedAt": now,
        }
        on_insert = {"createdAt": now}
        if self._approves(existing, profile):
            fields.update(verificationStatus="approved", autoApprovedAt=now)
        else:
            on_insert["verificationStatus"] = "pending"
        self.alumni.update_one({"linkedinSlug": slug}, {"$set": fields, "$setOnInsert": on_insert}, upsert=True)
        return "updated" if existing else "created"

    @staticmethod
    def _approves(existing: Optional[Dict[str, Any]], profile: Dict[str, Any]) -> bool:
        """Whether this fetch makes the profile public.

        The scraper approves a profile once, and only while nobody else has decided:
        `autoApprovedAt` marks that it did, so a profile an admin rejected or sent
        back to pending afterwards stays that way on later fetches.
        """
        if not profile.get("iiitlEducationFound"):
            return False  # may be the wrong person: an admin checks it first
        if existing is None:
            return True
        return existing.get("verificationStatus") == "pending" and not existing.get("autoApprovedAt")

    @staticmethod
    def _linkedin_seen(existing: Optional[Dict[str, Any]], profile: Dict[str, Any], fetched_at: dt.datetime):
        """LinkedIn's latest value of each member-editable field, and when that value was first seen.

        A fetch that finds the same value again does not count as a change, so it
        cannot undo an edit the member made in between.
        """
        seen = dict((existing or {}).get("linkedin") or {})
        changed_at = dict((existing or {}).get("linkedinChangedAt") or {})
        for field in MEMBER_FIELDS:
            value = profile.get(field) or None
            if field not in changed_at or seen.get(field) != value:
                changed_at[field] = fetched_at
            seen[field] = value
        return seen, changed_at

    def _refresh_claimed(self, existing: Dict[str, Any], profile: Dict[str, Any], seen: Dict[str, Any],
                         changed_at: Dict[str, dt.datetime], tracking: Dict[str, Any]) -> None:
        """Applies LinkedIn's newer values to a claimed profile and to the member's own account."""
        member = self.users.find_one({"alumnusId": existing["_id"]}, {"privacy": 1, "profileEditedAt": 1}) or {}
        edited_at = member.get("profileEditedAt") or {}
        privacy = member.get("privacy") or {}
        hidden = {"company": privacy.get("showCompany") is False, "city": privacy.get("showCity") is False}

        listing, own = dict(tracking), {}
        for field in MEMBER_FIELDS:
            value, last_edit = seen[field], _aware(edited_at.get(field))
            if not value or (last_edit and last_edit >= _aware(changed_at[field])):
                continue  # LinkedIn has nothing for it, or the member's edit is the newer one
            own[field] = value
            if not hidden.get(field):  # a hidden field stays out of the public listing
                listing[field] = value

        # The role goes with the company: it follows LinkedIn while the company shown is LinkedIn's.
        same_company = bool(seen["company"]) and (existing.get("company") or "").casefold() == seen["company"].casefold()
        if profile.get("role") and ("company" in own or same_company):
            listing["role"] = profile["role"]

        self.alumni.update_one({"_id": existing["_id"]}, {"$set": listing})
        if own and member:
            self.users.update_one({"_id": member["_id"]}, {"$set": own})

    # ---- run state ---------------------------------------------------------

    def daily_count(self, day: str) -> int:
        doc = self.state.find_one({"_id": f"daily:{day}"})
        return int(doc.get("profiles", 0)) if doc else 0

    def set_cooldown(self, until: dt.datetime, reason: str) -> None:
        self.state.update_one({"_id": "cooldown"}, {"$set": {"until": until, "reason": reason}}, upsert=True)

    def active_cooldown(self) -> Optional[Dict[str, Any]]:
        doc = self.state.find_one({"_id": "cooldown"})
        if not doc or not doc.get("until"):
            return None
        until = doc["until"]
        if until.tzinfo is None:
            until = until.replace(tzinfo=dt.timezone.utc)
        return doc if until > utcnow() else None

    def clear_cooldown(self) -> None:
        self.state.delete_one({"_id": "cooldown"})

    def acquire_lock(self, owner: str, ttl: dt.timedelta) -> bool:
        """Only one run may use the LinkedIn account at a time, even across machines."""
        now = utcnow()
        try:
            self.state.find_one_and_update(
                {"_id": LOCK_ID, "$or": [{"expiresAt": {"$lt": now}}, {"owner": owner}]},
                {"$set": {"owner": owner, "expiresAt": now + ttl, "startedAt": now}},
                upsert=True,
                return_document=ReturnDocument.AFTER,
            )
            return True
        except DuplicateKeyError:
            return False

    def refresh_lock(self, owner: str, ttl: dt.timedelta) -> bool:
        """Extends the lock. False if this run no longer holds it (it expired and another run took it)."""
        result = self.state.update_one({"_id": LOCK_ID, "owner": owner}, {"$set": {"expiresAt": utcnow() + ttl}})
        return result.matched_count == 1

    def release_lock(self, owner: str) -> None:
        self.state.delete_one({"_id": LOCK_ID, "owner": owner})

    def lock_holder(self) -> Optional[Dict[str, Any]]:
        return self.state.find_one({"_id": LOCK_ID})

    def counts(self) -> Dict[str, int]:
        counts = {QUEUED: 0, DONE: 0, FAILED: 0, NOT_FOUND: 0}
        for row in self.queue.aggregate([{"$group": {"_id": "$state", "n": {"$sum": 1}}}]):
            counts[row["_id"]] = row["n"]
        return counts

    def counts_by_degree(self) -> Dict[str, Dict[str, int]]:
        table: Dict[str, Dict[str, int]] = {}
        pipeline = [{"$group": {"_id": {"degree": "$degree", "state": "$state"}, "n": {"$sum": 1}}}]
        for row in self.queue.aggregate(pipeline):
            degree = row["_id"].get("degree") or "unknown"
            table.setdefault(degree, {})[row["_id"]["state"]] = row["n"]
        return table

    def recent_failures(self, limit: int = 5) -> List[Dict[str, Any]]:
        return list(self.queue.find({"state": FAILED}, {"lastError": 1, "attempts": 1})
                    .sort("lastAttemptAt", -1).limit(limit))
