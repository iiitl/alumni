import datetime as dt

import mongomock
import pytest

from alumni_scraper.sources import SourceRow
from alumni_scraper.store import DONE, FAILED, LOCK_ID, NOT_FOUND, QUEUED, Store, utcnow


@pytest.fixture
def store():
    s = Store(mongomock.MongoClient(tz_aware=True)["test"])
    s.ensure_indexes()
    return s


def row(slug, file="a.xlsx", line=2, **fields):
    return SourceRow(file=file, sheet="Sheet1", row=line, slug=slug, fields=fields)


def test_import_queues_new_profiles_and_merges_sources(store):
    assert store.import_rows([row("aarav", name="Aarav"), row("aarav", file="b.xlsx", line=9), row("ishita")]) == {
        "new": 2, "updated": 0, "forgotten": 0}
    doc = store.queue.find_one({"_id": "aarav"})
    assert doc["state"] == QUEUED and doc["attempts"] == 0
    assert doc["url"] == "https://www.linkedin.com/in/aarav/"
    assert len(doc["sources"]) == 2

    # Re-importing the same row replaces it rather than adding a copy, and keeps the state.
    store.queue.update_one({"_id": "aarav"}, {"$set": {"state": DONE}})
    assert store.import_rows([row("aarav", name="Aarav Mehta")]) == {"new": 0, "updated": 1, "forgotten": 0}
    doc = store.queue.find_one({"_id": "aarav"})
    assert doc["state"] == DONE
    assert sorted(s.get("name", "") for s in doc["sources"]) == ["", "Aarav Mehta"]


def test_next_item_prefers_untried_profiles(store):
    store.import_rows([row("a"), row("b")])
    store.mark_attempt("a", "2026-12-10")
    store.mark_failed("a", "timeout")
    assert store.next_item(max_attempts=3)["_id"] == "b"
    store.mark_attempt("b", "2026-12-10")
    store.mark_done("b", "b")
    assert store.next_item(max_attempts=3) is None  # "a" failed just now: not retried yet
    store.queue.update_one({"_id": "a"}, {"$set": {"lastAttemptAt": utcnow() - dt.timedelta(hours=7)}})
    assert store.next_item(max_attempts=3)["_id"] == "a"
    assert store.next_item(max_attempts=1) is None
    assert store.daily_count("2026-12-10") == 2


def test_undo_attempt(store):
    store.import_rows([row("a")])
    store.mark_attempt("a", "2026-12-10")
    store.undo_attempt("a")
    assert store.queue.find_one({"_id": "a"})["attempts"] == 0


def test_profile_with_iiitl_education_is_approved_and_keeps_following_linkedin(store):
    scraped = {"name": "Aarav", "company": "Google", "iiitlEducationFound": True}
    assert store.upsert_alumni("aarav", scraped, utcnow()) == "created"
    doc = store.alumni.find_one({"linkedinSlug": "aarav"})
    assert doc["verificationStatus"] == "approved" and doc["autoApprovedAt"]

    # Approval does not freeze it: the next fetch still replaces the scraped fields.
    assert store.upsert_alumni("aarav", {**scraped, "company": "Stripe", "skills": ["Go"]}, utcnow()) == "updated"
    doc = store.alumni.find_one({"linkedinSlug": "aarav"})
    assert (doc["verificationStatus"], doc["company"], doc["skills"]) == ("approved", "Stripe", ["Go"])


@pytest.mark.parametrize("decision", ["rejected", "pending"])
def test_an_admins_decision_on_an_approved_profile_survives_later_fetches(store, decision):
    scraped = {"name": "Aarav", "company": "Google", "iiitlEducationFound": True}
    store.upsert_alumni("aarav", scraped, utcnow())
    store.alumni.update_one({"linkedinSlug": "aarav"}, {"$set": {"verificationStatus": decision}})
    store.upsert_alumni("aarav", {**scraped, "company": "Stripe"}, utcnow())
    doc = store.alumni.find_one({"linkedinSlug": "aarav"})
    assert (doc["verificationStatus"], doc["company"]) == (decision, "Stripe")


def test_pending_profile_is_approved_once_its_iiitl_education_is_found(store):
    # Without the education entry it waits for an admin, however often it is fetched.
    for _ in range(2):
        store.upsert_alumni("aarav", {"name": "Aarav", "iiitlEducationFound": False}, utcnow())
        doc = store.alumni.find_one({"linkedinSlug": "aarav"})
        assert doc["verificationStatus"] == "pending" and "autoApprovedAt" not in doc

    # Also covers profiles saved as pending before the scraper approved anything.
    store.upsert_alumni("aarav", {"name": "Aarav", "iiitlEducationFound": True}, utcnow())
    assert store.alumni.find_one({"linkedinSlug": "aarav"})["verificationStatus"] == "approved"


def test_upsert_alumni_creates_pending_and_leaves_the_rest_of_a_claimed_profile_alone(store):
    now = utcnow()
    assert store.upsert_alumni("aarav", {"name": "Aarav", "company": "Google"}, now) == "created"
    doc = store.alumni.find_one({"linkedinSlug": "aarav"})
    assert doc["verificationStatus"] == "pending"
    assert doc["linkedinUrl"] == "https://www.linkedin.com/in/aarav/"

    assert store.upsert_alumni("aarav", {"name": "Aarav", "company": "Stripe"}, now) == "updated"
    assert store.alumni.find_one({"linkedinSlug": "aarav"})["company"] == "Stripe"

    store.alumni.update_one({"linkedinSlug": "aarav"}, {"$set": {"verificationStatus": "claimed", "name": "Own name"}})
    scraped = {"name": "Scraped name", "about": "Scraped bio", "skills": ["Go"], "company": "Stripe"}
    assert store.upsert_alumni("aarav", scraped, now) == "claimed"
    doc = store.alumni.find_one({"linkedinSlug": "aarav"})
    assert doc["name"] == "Own name" and "about" not in doc and "skills" not in doc
    assert store.alumni.count_documents({}) == 1


def claim(store, slug="aarav", **user_fields):
    """Marks the profile claimed and links a website account to it, as the site does."""
    alumnus = store.alumni.find_one({"linkedinSlug": slug})
    store.alumni.update_one({"_id": alumnus["_id"]}, {"$set": {"verificationStatus": "claimed"}})
    store.users.insert_one({"email": f"{slug}@iiitl.ac.in", "alumnusId": alumnus["_id"], **user_fields})
    return alumnus["_id"]


def test_linkedin_change_is_tracked_only_when_the_value_changes(store):
    first = dt.datetime(2026, 11, 1, 9, 0, tzinfo=dt.timezone.utc)
    later = first + dt.timedelta(days=30)
    store.upsert_alumni("aarav", {"name": "Aarav", "company": "Google", "city": "Pune"}, first)
    store.upsert_alumni("aarav", {"name": "Aarav", "company": "Stripe", "city": "Pune"}, later)
    doc = store.alumni.find_one({"linkedinSlug": "aarav"})
    assert doc["linkedin"] == {"headline": None, "company": "Stripe", "city": "Pune"}
    assert doc["linkedinChangedAt"]["company"] == later
    assert doc["linkedinChangedAt"]["city"] == first


def test_claimed_profile_keeps_the_members_edit_until_linkedin_changes_after_it(store):
    day = dt.timedelta(days=1)
    start = utcnow() - 10 * day
    store.upsert_alumni("aarav", {"name": "Aarav", "role": "SDE", "company": "Google", "city": "Pune"}, start)
    alumnus_id = claim(store, company="Own startup", city="Pune",
                       profileEditedAt={"company": start + 2 * day})
    store.alumni.update_one({"_id": alumnus_id}, {"$set": {"company": "Own startup"}})

    # LinkedIn still says Google: the member's later edit stands, on the listing and on their account.
    assert store.upsert_alumni(
        "aarav", {"name": "Aarav", "role": "SDE", "company": "Google", "city": "Pune"}, start + 4 * day) == "claimed"
    assert store.alumni.find_one({"_id": alumnus_id})["company"] == "Own startup"
    assert store.users.find_one({"alumnusId": alumnus_id})["company"] == "Own startup"

    # LinkedIn changes after the edit: it wins, and the role comes with the company.
    store.upsert_alumni(
        "aarav", {"name": "Aarav", "role": "Staff Engineer", "company": "Stripe", "city": "Pune"}, start + 6 * day)
    doc = store.alumni.find_one({"_id": alumnus_id})
    assert (doc["company"], doc["role"]) == ("Stripe", "Staff Engineer")
    assert store.users.find_one({"alumnusId": alumnus_id})["company"] == "Stripe"


def test_claimed_profile_takes_linkedin_for_fields_the_member_never_edited(store):
    start = utcnow() - dt.timedelta(days=5)
    store.upsert_alumni("aarav", {"name": "Aarav", "headline": "SDE at Google", "city": "Pune"}, start)
    alumnus_id = claim(store, headline="SDE at Google", city="Pune")
    store.upsert_alumni("aarav", {"name": "Aarav", "headline": "Staff at Stripe", "city": "Bengaluru"}, utcnow())
    doc = store.alumni.find_one({"_id": alumnus_id})
    assert (doc["headline"], doc["city"]) == ("Staff at Stripe", "Bengaluru")
    user = store.users.find_one({"alumnusId": alumnus_id})
    assert (user["headline"], user["city"]) == ("Staff at Stripe", "Bengaluru")


def test_claimed_profile_keeps_the_members_value_when_linkedin_has_none(store):
    start = utcnow() - dt.timedelta(days=5)
    store.upsert_alumni("aarav", {"name": "Aarav", "company": "Google", "city": "Pune"}, start)
    alumnus_id = claim(store, company="Google", city="Pune")
    store.upsert_alumni("aarav", {"name": "Aarav", "company": None, "city": ""}, utcnow())
    doc = store.alumni.find_one({"_id": alumnus_id})
    assert (doc["company"], doc["city"]) == ("Google", "Pune")
    assert store.users.find_one({"alumnusId": alumnus_id})["company"] == "Google"


def test_claimed_profile_never_lists_a_field_the_member_hides(store):
    start = utcnow() - dt.timedelta(days=5)
    store.upsert_alumni("aarav", {"name": "Aarav", "company": "Google", "city": "Pune"}, start)
    alumnus_id = claim(store, company="Google", city="Pune", privacy={"showCompany": False, "showCity": True})
    store.alumni.update_one({"_id": alumnus_id}, {"$set": {"company": None}})
    store.upsert_alumni("aarav", {"name": "Aarav", "company": "Stripe", "city": "Bengaluru"}, utcnow())
    doc = store.alumni.find_one({"_id": alumnus_id})
    assert doc["company"] is None and doc["city"] == "Bengaluru"
    # Their own account still gets the newer value, for when they show it again.
    assert store.users.find_one({"alumnusId": alumnus_id})["company"] == "Stripe"


def test_lock_is_exclusive_until_released_or_expired(store):
    ttl = dt.timedelta(minutes=30)
    assert store.acquire_lock("vm-1", ttl)
    assert store.acquire_lock("vm-1", ttl)  # the holder may re-acquire
    assert not store.acquire_lock("vm-2", ttl)
    store.release_lock("vm-1")
    assert store.acquire_lock("vm-2", ttl)
    store.state.update_one({"_id": "run-lock"}, {"$set": {"expiresAt": utcnow() - dt.timedelta(seconds=1)}})
    assert store.acquire_lock("vm-3", ttl)


def test_cooldown(store):
    assert store.active_cooldown() is None
    store.set_cooldown(utcnow() + dt.timedelta(hours=1), "HTTP 999")
    assert store.active_cooldown()["reason"] == "HTTP 999"
    store.set_cooldown(utcnow() - dt.timedelta(hours=1), "old")
    assert store.active_cooldown() is None


def test_requeue(store):
    store.import_rows([row("a"), row("b"), row("c")])
    store.mark_failed("a", "x")
    store.mark_not_found("b", "404")
    store.mark_done("c", "c")
    store.queue.update_one({"_id": "c"}, {"$set": {"doneAt": utcnow() - dt.timedelta(days=200)}})
    assert store.requeue(failed=True) == 1
    assert store.requeue(older_than_days=180) == 1
    assert store.counts() == {QUEUED: 2, DONE: 0, FAILED: 0, NOT_FOUND: 1}


def test_import_records_degree_and_run_can_filter_on_it(store):
    store.import_rows([row("mba", program="MBA (Digital Business)"), row("bt", rollNo="LCS2019001"),
                       row("unknown")])
    assert store.queue.find_one({"_id": "bt"})["degree"] == "B.Tech"
    assert store.next_item(3, ["B.Tech"])["_id"] == "bt"
    store.mark_done("bt", "bt")
    assert store.next_item(3, ["B.Tech"]) is None
    assert store.next_item(3)["_id"] in ("mba", "unknown")
    assert store.counts_by_degree()["B.Tech"] == {DONE: 1}


def test_no_consent_removes_everything_about_a_person(store):
    store.import_rows([row("aarav"), row("ishita")])
    store.save_snapshot("aarav", "aarav", {"topCard": {"name": "Aarav"}})
    store.upsert_alumni("aarav", {"name": "Aarav"}, utcnow())
    result = store.import_rows([row("ishita")], no_consent=["aarav"])
    assert result["forgotten"] == 1
    assert store.queue.find_one({"_id": "aarav"}) is None
    assert store.snapshots.count_documents({}) == 0
    assert store.alumni.count_documents({}) == 0


def test_forget_follows_profile_redirects(store):
    # Listed under an old URL; LinkedIn redirected it to the new one.
    store.import_rows([row("old-name"), row("ishita")])
    store.save_snapshot("old-name", "new-name", {"topCard": {"name": "Aarav"}})
    store.upsert_alumni("new-name", {"name": "Aarav"}, utcnow())
    store.mark_done("old-name", "new-name")
    store.upsert_alumni("ishita", {"name": "Ishita"}, utcnow())

    store.import_rows([row("ishita")], no_consent=["old-name"])
    assert store.alumni.find_one({"linkedinSlug": "new-name"}) is None
    assert store.snapshots.count_documents({}) == 0
    assert store.alumni.find_one({"linkedinSlug": "ishita"}) is not None


def test_withholding_consent_under_a_new_url_covers_the_old_one(store):
    store.import_rows([row("old-name")])
    store.mark_done("old-name", "new-name")
    result = store.import_rows([row("old-name")], no_consent=["new-name"])
    assert result["new"] == 0
    assert store.queue.count_documents({}) == 0


def test_refresh_lock_reports_a_lost_lock(store):
    ttl = dt.timedelta(minutes=30)
    assert store.acquire_lock("a", ttl)
    assert store.refresh_lock("a", ttl) is True
    store.state.update_one({"_id": LOCK_ID}, {"$set": {"expiresAt": utcnow() - dt.timedelta(seconds=1)}})
    assert store.acquire_lock("b", ttl)
    assert store.refresh_lock("a", ttl) is False
