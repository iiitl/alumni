"""Settings read from the environment (and `scraper/.env`)."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Tuple

from dotenv import load_dotenv

SCRAPER_DIR = Path(__file__).resolve().parent.parent


R2_VARIABLES = ("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL")


class ConfigError(Exception):
    """A setting is missing or malformed."""


@dataclass(frozen=True)
class Settings:
    mongodb_uri: Optional[str]
    mongodb_db: Optional[str]
    linkedin_email: Optional[str]
    linkedin_password: Optional[str]
    session_file: Path
    headless: bool
    timezone: str
    # Fetching happens only in sessions: `sessions_per_day` sessions of
    # `session_minutes`, the first at `first_session_at`, `session_gap_minutes` apart.
    first_session_at: Tuple[int, int]
    session_minutes: int
    session_gap_minutes: int
    sessions_per_day: int
    profile_interval_seconds: Tuple[float, float]
    daily_limit: int
    max_attempts: int
    cooldown_hours: float
    # Cloudflare R2 bucket for profile photos; photos are skipped when unset.
    r2_account_id: Optional[str] = None
    r2_access_key_id: Optional[str] = None
    r2_secret_access_key: Optional[str] = None
    r2_bucket: Optional[str] = None
    r2_public_url: Optional[str] = None


def _range(name: str, default: str, cast=float) -> tuple:
    raw = os.environ.get(name, default).strip()
    try:
        low, high = (cast(part.strip()) for part in raw.split("-", 1))
    except ValueError as exc:
        raise ConfigError(f"{name} must look like '{default}', got '{raw}'") from exc
    if low > high:
        raise ConfigError(f"{name}: the first number must not be larger than the second")
    return low, high


def _int(name: str, default: int) -> int:
    raw = os.environ.get(name, str(default)).strip()
    try:
        return int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a whole number, got '{raw}'") from exc


def _float(name: str, default: float) -> float:
    raw = os.environ.get(name, str(default)).strip()
    try:
        return float(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a number, got '{raw}'") from exc


def _clock_time(name: str, default: str) -> Tuple[int, int]:
    raw = os.environ.get(name, default).strip()
    match = re.fullmatch(r"(\d{1,2})(?::(\d{2}))?", raw)
    if not match or int(match.group(1)) > 23 or int(match.group(2) or 0) > 59:
        raise ConfigError(f"{name} must be a time like {default}, got '{raw}'")
    return int(match.group(1)), int(match.group(2) or 0)


def load_settings() -> Settings:
    """Loads settings, letting real environment variables override `.env`."""
    load_dotenv(SCRAPER_DIR / ".env", override=False)

    session_file = Path(os.environ.get("SESSION_FILE", "state/linkedin_session.json"))
    if not session_file.is_absolute():
        session_file = SCRAPER_DIR / session_file

    session_minutes = _int("SESSION_MINUTES", 30)
    gap_minutes = _int("SESSION_GAP_MINUTES", 180)
    sessions_per_day = _int("SESSIONS_PER_DAY", 4)
    if session_minutes < 1 or gap_minutes < 0 or sessions_per_day < 1:
        raise ConfigError("SESSION_MINUTES and SESSIONS_PER_DAY must be at least 1, SESSION_GAP_MINUTES at least 0")
    if sessions_per_day * session_minutes + (sessions_per_day - 1) * gap_minutes > 24 * 60:
        raise ConfigError("SESSIONS_PER_DAY sessions of SESSION_MINUTES with SESSION_GAP_MINUTES between them "
                          "must fit in 24 hours")

    interval = _range("PROFILE_INTERVAL_SECONDS", "50-70")
    if interval[0] < 0:
        raise ConfigError("PROFILE_INTERVAL_SECONDS must not be negative")
    # By default the daily limit is what the schedule allows, as a backstop.
    average = max(sum(interval) / 2, 1)
    default_limit = max(1, round(sessions_per_day * session_minutes * 60 / average))

    # Photos are on when the R2 keys are set; then the bucket and its URL are needed too.
    r2 = {name: (os.environ.get(name) or "").strip() or None for name in R2_VARIABLES}
    if not any(r2[name] for name in R2_VARIABLES[:3]):
        r2 = dict.fromkeys(R2_VARIABLES)
    elif not all(r2.values()):
        missing = ", ".join(name for name, value in r2.items() if not value)
        raise ConfigError(f"Photos need all of the R2 settings; missing {missing}")
    if r2["R2_PUBLIC_URL"] and not r2["R2_PUBLIC_URL"].startswith("https://"):
        raise ConfigError("R2_PUBLIC_URL must be an https:// URL, e.g. https://media.example.com")

    return Settings(
        mongodb_uri=os.environ.get("MONGODB_URI") or None,
        mongodb_db=os.environ.get("MONGODB_DB") or None,
        linkedin_email=os.environ.get("LINKEDIN_EMAIL") or None,
        linkedin_password=os.environ.get("LINKEDIN_PASSWORD") or None,
        session_file=session_file,
        headless=os.environ.get("HEADLESS", "false").strip().lower() in ("1", "true", "yes"),
        timezone=os.environ.get("TIMEZONE", "Asia/Kolkata"),
        first_session_at=_clock_time("FIRST_SESSION_AT", "09:00"),
        session_minutes=session_minutes,
        session_gap_minutes=gap_minutes,
        sessions_per_day=sessions_per_day,
        profile_interval_seconds=interval,
        daily_limit=_int("DAILY_PROFILE_LIMIT", default_limit),
        max_attempts=_int("MAX_ATTEMPTS", 3),
        cooldown_hours=_float("COOLDOWN_HOURS", 24),
        r2_account_id=r2["R2_ACCOUNT_ID"],
        r2_access_key_id=r2["R2_ACCESS_KEY_ID"],
        r2_secret_access_key=r2["R2_SECRET_ACCESS_KEY"],
        r2_bucket=r2["R2_BUCKET"],
        r2_public_url=r2["R2_PUBLIC_URL"],
    )
