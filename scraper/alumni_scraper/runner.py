"""The fetch loop: take the next profile from the queue, fetch it, store it, wait, repeat."""

from __future__ import annotations

import datetime as dt
import os
import socket
import traceback
from typing import Callable, ContextManager, List, Optional, Tuple

from alumni_scraper.browser import FetchError, LinkedInBrowser, ProfileUnavailable, RateLimited, SessionBlocked
from alumni_scraper.config import Settings
from alumni_scraper.pacing import Pacer
from alumni_scraper.parse import capture_problem, parse_profile
from alumni_scraper.store import Store, utcnow

EXIT_OK = 0
EXIT_SESSION = 2
EXIT_RATE_LIMITED = 3
EXIT_FAILURES = 4
EXIT_LOCKED = 5

MAX_FAILURES_IN_ROW = 3
MAX_UNAVAILABLE_IN_ROW = 5
LOCK_TTL = dt.timedelta(minutes=30)


def run(
    settings: Settings,
    store: Store,
    browser_factory: Callable[[], ContextManager[LinkedInBrowser]],
    pacer: Pacer,
    max_profiles: Optional[int] = None,
    log: Callable[[str], None] = print,
    degrees: Optional[List[str]] = None,
) -> int:
    cooldown = store.active_cooldown()
    if cooldown:
        log(f"LinkedIn rate-limited this account; cooling down until {cooldown['until']:%Y-%m-%d %H:%M} UTC "
            f"({cooldown.get('reason')}). Not starting. Use `status` to check, `clear-cooldown` to override.")
        return EXIT_RATE_LIMITED

    owner = f"{socket.gethostname()}:{os.getpid()}"
    if not store.acquire_lock(owner, LOCK_TTL):
        holder = store.lock_holder() or {}
        log(f"Another run is using the account ({holder.get('owner')}, lock expires {holder.get('expiresAt')}).")
        return EXIT_LOCKED
    pacer.on_tick = lambda: store.refresh_lock(owner, LOCK_TTL)

    try:
        if store.next_item(settings.max_attempts, degrees) is None:
            only = f" for {', '.join(degrees)}" if degrees else ""
            log(f"Nothing to fetch{only}: the queue is empty. Import spreadsheets with `import` first.")
            return EXIT_OK
        pacer.wait_for_session()
        with browser_factory() as browser:
            return _loop(settings, store, browser, pacer, max_profiles, log, degrees, owner)
    except SessionBlocked as exc:
        log(f"Signed out or stopped at a security check: {exc}\n"
            "Run `python -m alumni_scraper login` and finish any verification in the window, then run again.")
        return EXIT_SESSION
    except RateLimited as exc:
        _cool_down(settings, store, str(exc), log)
        return EXIT_RATE_LIMITED
    finally:
        store.release_lock(owner)


def _cool_down(settings: Settings, store: Store, reason: str, log: Callable[[str], None]) -> None:
    until = utcnow() + dt.timedelta(hours=settings.cooldown_hours)
    store.set_cooldown(until, reason)
    log(f"Rate limited ({reason}). Stopping; no runs until {until:%Y-%m-%d %H:%M} UTC.")


def _loop(settings, store: Store, browser: LinkedInBrowser, pacer: Pacer, max_profiles, log, degrees,
          owner: str) -> int:
    processed = failures_in_row = unavailable_in_row = 0
    announced = None

    while True:
        window = pacer.current_session()
        if window is None:
            if announced is not None:
                log("Session over.")
                announced = None
                browser.idle()
            pacer.wait_for_session()
            continue
        if window != announced:
            log(f"Session {window[0]:%H:%M}-{window[1]:%H:%M %Z} started.")
            announced = window
            browser.check_session()

        day = pacer.today()
        if store.daily_count(day) >= settings.daily_limit:
            log(f"Daily limit of {settings.daily_limit} profiles reached.")
            browser.idle()
            announced = None
            pacer.wait_for_next_day()
            continue

        item = store.next_item(settings.max_attempts, degrees)
        if item is None:
            log("Queue finished.")
            return EXIT_OK
        # Renewed here too, since back-to-back fetches never sleep long enough to
        # renew it in the pacer. Losing it means another run took over the account.
        if not store.refresh_lock(owner, LOCK_TTL):
            log("Another run took over the account (this run's lock expired). Stopping.")
            return EXIT_LOCKED
        slug = item["_id"]
        store.mark_attempt(slug, day)
        pacer.profile_started()

        try:
            raw = browser.fetch_profile(slug)
        except ProfileUnavailable as exc:
            store.mark_not_found(slug, str(exc))
            unavailable_in_row += 1
            log(f"[not found] {slug}: {exc}")
        except (SessionBlocked, RateLimited) as exc:
            store.undo_attempt(slug)
            if isinstance(exc, RateLimited):
                _cool_down(settings, store, str(exc), log)
                return EXIT_RATE_LIMITED
            raise
        except FetchError as exc:
            store.mark_failed(slug, str(exc))
            failures_in_row += 1
            log(f"[failed] {slug}: {exc}")
        else:
            unavailable_in_row = 0
            photo = browser.fetch_photo(raw.get("photoUrl")) if store.photos is not None else None
            if _store_profile(store, slug, raw, log, photo):
                failures_in_row = 0
            else:
                failures_in_row += 1

        processed += 1
        browser.save_session()

        if failures_in_row >= MAX_FAILURES_IN_ROW:
            log(f"{failures_in_row} profiles in a row could not be read. Stopping so no more views are wasted: "
                "LinkedIn may have changed its page layout. Check `status` and the latest snapshot.")
            return EXIT_FAILURES
        if unavailable_in_row >= MAX_UNAVAILABLE_IN_ROW:
            log(f"{unavailable_in_row} profiles in a row were unavailable. Stopping: the account may be "
                "limited from viewing profiles. Open LinkedIn by hand to check.")
            return EXIT_FAILURES
        if max_profiles is not None and processed >= max_profiles:
            log(f"Stopped after {processed} profile(s) (--max).")
            return EXIT_OK
        if store.next_item(settings.max_attempts, degrees) is None:
            log("Queue finished.")
            return EXIT_OK
        pacer.between_profiles()


def _store_profile(store: Store, slug: str, raw: dict, log, photo: Optional[Tuple[bytes, str]] = None) -> bool:
    resolved = raw.get("resolvedSlug") or slug
    # `import` may have forgotten this person (consent withdrawn) while the page
    # was loading. Checked before writing, and again after, in case it happened
    # in between; then whatever was written is removed.
    if not store.is_queued(slug):
        log(f"[skipped] {slug}: removed from the queue during the fetch (consent withdrawn)")
        return True
    problem = capture_problem(raw)
    if problem:
        store.save_rejected_capture(slug, resolved, raw, problem)
        store.mark_failed(slug, problem)
        log(f"[failed] {slug}: {problem} (capture kept in rejected_captures)")
        return False
    fetched_at = store.save_snapshot(slug, resolved, raw)
    try:
        profile = parse_profile(raw, store.sources_for(slug, resolved))
    except Exception as exc:  # a parser bug must not lose the snapshot or stop silently
        store.mark_failed(slug, f"Parse error: {exc}")
        log(f"[failed] {slug}: parse error (snapshot saved)\n{traceback.format_exc()}")
        return False
    if store.photos is not None and not store.is_claimed(resolved):
        _attach_photo(store, resolved, raw, photo, profile, log)
    outcome = store.upsert_alumni(resolved, profile, fetched_at)
    store.mark_done(slug, resolved)
    if not store.is_queued(slug):
        store.forget([slug, resolved])
        log(f"[skipped] {slug}: consent withdrawn during the fetch; nothing kept")
        return True
    log(f"[{outcome}] {profile['name']} - {profile.get('role') or '?'} at {profile.get('company') or '?'}"
        f" (batch {profile.get('batch') or '?'}, {profile.get('branch') or '?'})")
    return True


def _attach_photo(store: Store, slug: str, raw: dict, photo: Optional[Tuple[bytes, str]], profile: dict,
                  log) -> None:
    """Copies the profile photo to R2. No photo on the page removes ours; a failed download keeps it."""
    if not raw.get("photoUrl"):
        store.photos.delete([slug])
        profile["photoUrl"] = None
        return
    if photo is None:
        log(f"[photo] {slug}: download failed; keeping any earlier photo")
        return
    try:
        profile["photoUrl"] = store.photos.save(slug, *photo)
    except Exception as exc:  # R2 being down must not lose the profile
        log(f"[photo] {slug}: not saved: {exc}")
