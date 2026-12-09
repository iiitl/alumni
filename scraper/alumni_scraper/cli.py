"""Command line: python -m alumni_scraper <command>."""

from __future__ import annotations

import argparse
import sys
from collections import Counter
from typing import List, Optional

from alumni_scraper.config import ConfigError, Settings, load_settings
from alumni_scraper.sources import degree_of


def _store(settings: Settings):
    from alumni_scraper.store import Store

    if not settings.mongodb_uri:
        raise ConfigError("MONGODB_URI is not set (put it in scraper/.env)")
    from alumni_scraper.photos import PhotoStore

    store = Store.connect(settings.mongodb_uri, settings.mongodb_db)
    store.ensure_indexes()
    store.photos = PhotoStore.from_settings(settings)
    return store


def _read_reports(paths: List[str]):
    from alumni_scraper.sources import expand_paths, read_file

    files = expand_paths(paths)
    if not files:
        raise ConfigError("No .xlsx, .xls or .csv files found in the given paths")
    reports = []
    for path in files:
        reports.extend(read_file(path))
    return reports


def cmd_inspect(args, settings: Settings) -> int:
    reports = _read_reports(args.paths)
    seen = set()
    for report in reports:
        print(f"\n{report.file} / {report.sheet}")
        print(f"  header row: {report.header_row or 'not found (only URLs will be read)'}")
        for name, header in report.columns.items():
            print(f"  {name:<9} <- column '{header}'")
        print(f"  rows: {report.data_rows}, with a LinkedIn profile: {len(report.rows)}, "
              f"without: {report.without_linkedin}, unusable LinkedIn links: {len(report.unsupported)}, "
              f"no consent (skipped): {len(report.no_consent)}")
        for row, value in report.unsupported[:5]:
            print(f"    row {row}: {value}")
        degrees = Counter(degree_of(r.fields.get("program"), r.fields.get("rollNo")) or "unknown" for r in report.rows)
        print("  by degree: " + ", ".join(f"{d} {n}" for d, n in degrees.most_common()))
        seen.update(row.slug for row in report.rows)
    print(f"\nUnique LinkedIn profiles across all files: {len(seen)}")
    return 0


def cmd_import(args, settings: Settings) -> int:
    reports = _read_reports(args.paths)
    rows = [row for report in reports for row in report.rows]
    no_consent = {slug for report in reports for _, slug in report.no_consent if slug}
    unsupported = sum(len(report.unsupported) for report in reports)
    result = _store(settings).import_rows(rows, no_consent)
    print(f"Read {len(rows)} rows with LinkedIn profiles from {len(reports)} sheet(s). "
          f"Queued {result['new']} new profile(s); updated spreadsheet data on {result['updated']}.")
    skipped = sum(len(report.no_consent) for report in reports)
    if skipped:
        print(f"Skipped {skipped} row(s) without consent; removed {result['forgotten']} earlier queue entries for them.")
    if unsupported:
        print(f"{unsupported} LinkedIn link(s) were not /in/ profile URLs and were skipped; see `inspect`.")
    return 0


def cmd_login(args, settings: Settings) -> int:
    from alumni_scraper.browser import interactive_login

    interactive_login(settings, wait_minutes=args.wait)
    return 0


def cmd_run(args, settings: Settings) -> int:
    from alumni_scraper.browser import LinkedInBrowser
    from alumni_scraper.pacing import Pacer
    from alumni_scraper.runner import run

    degrees = _degrees(args.degree)
    store = _store(settings)
    pacer = Pacer(settings)
    if degrees:
        print(f"Only fetching: {', '.join(degrees)}")
    return run(settings, store, lambda: LinkedInBrowser(settings), pacer, max_profiles=args.max, degrees=degrees)


def _degrees(values: Optional[List[str]]) -> Optional[List[str]]:
    if not values:
        return None
    degrees = []
    for value in values:
        degree = degree_of(value)
        if degree is None:
            raise ConfigError(f"Unknown degree '{value}'; use btech, mtech, mba, msc or phd")
        degrees.append(degree)
    return degrees


def cmd_parse(args, settings: Settings) -> int:
    from alumni_scraper.parse import capture_problem, parse_profile

    store = _store(settings)
    done = skipped = 0
    for snapshot in store.iter_snapshots(args.slug):
        raw = snapshot.get("raw") or {}
        # Same check as a run: an incomplete capture must not overwrite a profile.
        problem = capture_problem(raw)
        if problem:
            print(f"  skipped {snapshot['_id']}: {problem}")
            skipped += 1
            continue
        profile = parse_profile(raw, store.sources_for(snapshot.get("requestedSlug") or snapshot["_id"], snapshot["_id"]))
        if args.dry_run:
            import json
            print(json.dumps(profile, indent=2, default=str))
        else:
            store.upsert_alumni(snapshot["_id"], profile, snapshot["fetchedAt"])
        done += 1
    print(f"Parsed {done} snapshot(s){' (dry run, nothing written)' if args.dry_run else ''}; "
          f"skipped {skipped} incomplete.")
    return 0


def cmd_status(args, settings: Settings) -> int:
    from alumni_scraper.pacing import Pacer

    store = _store(settings)
    counts = store.counts()
    today = Pacer(settings).today()
    print("Queue: " + ", ".join(f"{state} {n}" for state, n in counts.items()))
    for degree, states in sorted(store.counts_by_degree().items()):
        print(f"  {degree}: " + ", ".join(f"{state} {n}" for state, n in sorted(states.items())))
    print(f"Profiles fetched today ({today}): {store.daily_count(today)} of {settings.daily_limit}")
    with_photo = store.alumni.count_documents({"photoUrl": {"$type": "string"}})
    print(f"Alumni records: {store.alumni.count_documents({})} ({with_photo} with a photo"
          f"{'' if store.photos else '; photos off, R2 not configured'})")
    cooldown = store.active_cooldown()
    if cooldown:
        print(f"Cooling down until {cooldown['until']:%Y-%m-%d %H:%M} UTC: {cooldown.get('reason')}")
    lock = store.lock_holder()
    if lock:
        print(f"Run lock held by {lock.get('owner')} until {lock.get('expiresAt')}")
    for failure in store.recent_failures():
        print(f"  failed: {failure['_id']} (attempts {failure.get('attempts')}): {failure.get('lastError')}")
    return 0


def cmd_requeue(args, settings: Settings) -> int:
    count = _store(settings).requeue(
        failed=args.failed, not_found=args.not_found, older_than_days=args.older_than_days, slugs=args.slug)
    print(f"Queued {count} profile(s) again.")
    return 0


def cmd_clear_cooldown(args, settings: Settings) -> int:
    _store(settings).clear_cooldown()
    print("Cooldown cleared.")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m alumni_scraper",
                                     description="Seed the alumni database from LinkedIn profiles in spreadsheets.")
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("inspect", help="show what would be read from spreadsheets (no database)")
    p.add_argument("paths", nargs="+", help="spreadsheet files or folders")
    p.set_defaults(func=cmd_inspect)

    p = sub.add_parser("import", help="add the LinkedIn profiles in spreadsheets to the queue")
    p.add_argument("paths", nargs="+", help="spreadsheet files or folders")
    p.set_defaults(func=cmd_import)

    p = sub.add_parser("login", help="sign in to LinkedIn in a visible browser and save the session")
    p.add_argument("--wait", type=int, default=10, help="minutes to wait for you to finish signing in")
    p.set_defaults(func=cmd_login)

    p = sub.add_parser("run", help="fetch queued profiles at a slow pace until the queue is done")
    p.add_argument("--max", type=int, default=None, help="stop after this many profiles (try 3 first)")
    p.add_argument("--degree", action="append",
                   help="only fetch alumni of this degree: btech, mtech, mba, msc, phd (repeatable)")
    p.set_defaults(func=cmd_run)

    p = sub.add_parser("parse", help="re-parse saved snapshots into alumni records (no LinkedIn visits)")
    p.add_argument("--slug", help="only this profile")
    p.add_argument("--dry-run", action="store_true", help="print the parsed records instead of writing them")
    p.set_defaults(func=cmd_parse)

    p = sub.add_parser("status", help="queue counts, today's usage, cooldown and recent failures")
    p.set_defaults(func=cmd_status)

    p = sub.add_parser("requeue", help="put profiles back in the queue")
    p.add_argument("--failed", action="store_true", help="profiles that failed")
    p.add_argument("--not-found", action="store_true", help="profiles that were not found")
    p.add_argument("--older-than-days", type=int, help="done profiles last fetched more than N days ago")
    p.add_argument("--slug", action="append", help="a specific profile slug (repeatable)")
    p.set_defaults(func=cmd_requeue)

    p = sub.add_parser("clear-cooldown", help="allow runs again before a rate-limit cooldown ends")
    p.set_defaults(func=cmd_clear_cooldown)
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        settings = load_settings()
        return args.func(args, settings)
    except (ConfigError, FileNotFoundError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\nStopped.", file=sys.stderr)
        return 130
