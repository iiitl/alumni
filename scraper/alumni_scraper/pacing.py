"""Keeps the scraper to a slow, fixed timetable.

Profiles are fetched only inside sessions. With the defaults that is four
30-minute sessions a day, 3 hours apart, starting at 09:00 (09:00, 12:30,
16:00, 19:30), at about one profile every 2 minutes. Outside a session the
browser leaves LinkedIn and the process sleeps.
"""

from __future__ import annotations

import datetime as dt
import random
import time
from typing import Callable, List, Optional, Tuple
from zoneinfo import ZoneInfo

from alumni_scraper.config import Settings

TICK_SECONDS = 300  # how often long sleeps wake to refresh the run lock
Window = Tuple[dt.datetime, dt.datetime]


class Pacer:
    def __init__(
        self,
        settings: Settings,
        sleep: Callable[[float], None] = time.sleep,
        clock: Optional[Callable[[], dt.datetime]] = None,
        log: Callable[[str], None] = print,
    ):
        self.settings = settings
        self.tz = ZoneInfo(settings.timezone)
        self._sleep = sleep
        self._clock = clock or (lambda: dt.datetime.now(self.tz))
        self._log = log
        self._last_profile_at: Optional[dt.datetime] = None
        self.on_tick: Callable[[], None] = lambda: None

    def now(self) -> dt.datetime:
        return self._clock().astimezone(self.tz)

    def today(self) -> str:
        return self.now().date().isoformat()

    # ---- the timetable -----------------------------------------------------

    def windows_for(self, day: dt.date) -> List[Window]:
        """The sessions that start on `day` (the last ones may run past midnight)."""
        hour, minute = self.settings.first_session_at
        first = dt.datetime.combine(day, dt.time(hour, minute), tzinfo=self.tz)
        step = dt.timedelta(minutes=self.settings.session_minutes + self.settings.session_gap_minutes)
        length = dt.timedelta(minutes=self.settings.session_minutes)
        return [(first + i * step, first + i * step + length) for i in range(self.settings.sessions_per_day)]

    def _nearby_windows(self) -> List[Window]:
        today = self.now().date()
        days = (today - dt.timedelta(days=1), today, today + dt.timedelta(days=1))
        return [window for day in days for window in self.windows_for(day)]

    def current_session(self) -> Optional[Window]:
        now = self.now()
        return next(((s, e) for s, e in self._nearby_windows() if s <= now < e), None)

    def in_session(self) -> bool:
        return self.current_session() is not None

    def next_session(self) -> Window:
        now = self.now()
        return min((s, e) for s, e in self._nearby_windows() if s > now)

    # ---- waiting -----------------------------------------------------------

    def sleep(self, seconds: float, reason: str) -> None:
        if seconds <= 0:
            return
        if seconds >= TICK_SECONDS:
            wake = self.now() + dt.timedelta(seconds=seconds)
            self._log(f"Sleeping {seconds / 60:.0f} min ({reason}), until {wake:%Y-%m-%d %H:%M %Z}")
        remaining = seconds
        while remaining > 0:
            chunk = min(remaining, TICK_SECONDS)
            self._sleep(chunk)
            remaining -= chunk
            self.on_tick()

    def wait_for_session(self) -> None:
        if self.in_session():
            return
        start, _ = self.next_session()
        self.sleep((start - self.now()).total_seconds(), "waiting for the next session")

    def wait_for_next_day(self) -> None:
        """After the daily limit: sleep until the first session that starts on a later date."""
        now = self.now()
        start = min(s for s, _ in self._nearby_windows() if s.date() > now.date())
        self.sleep((start - now).total_seconds(), "daily limit reached")

    def profile_started(self) -> None:
        self._last_profile_at = self.now()

    def between_profiles(self) -> None:
        """Waits so profiles start about PROFILE_INTERVAL_SECONDS apart, counting the fetch itself."""
        interval = random.uniform(*self.settings.profile_interval_seconds)
        elapsed = (self.now() - self._last_profile_at).total_seconds() if self._last_profile_at else 0
        self.sleep(interval - elapsed, "gap between profiles")
