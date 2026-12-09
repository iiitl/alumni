import datetime as dt
from zoneinfo import ZoneInfo

import pytest

from alumni_scraper.config import ConfigError, Settings, load_settings
from alumni_scraper.pacing import Pacer

IST = ZoneInfo("Asia/Kolkata")


@pytest.fixture(autouse=True)
def no_dotenv(monkeypatch):
    """Keep a local scraper/.env from leaking into these tests."""
    monkeypatch.setattr("alumni_scraper.config.load_dotenv", lambda *args, **kwargs: None)


def settings(**overrides):
    values = dict(
        mongodb_uri=None, mongodb_db=None, linkedin_email=None, linkedin_password=None,
        session_file=None, headless=True, timezone="Asia/Kolkata",
        first_session_at=(9, 0), session_minutes=30, session_gap_minutes=180, sessions_per_day=4,
        profile_interval_seconds=(120, 120), daily_limit=60, max_attempts=3, cooldown_hours=24,
    )
    values.update(overrides)
    return Settings(**values)


class FakeClock:
    def __init__(self, start):
        self.now = start
        self.slept = []

    def __call__(self):
        return self.now

    def sleep(self, seconds):
        self.slept.append(seconds)
        self.now += dt.timedelta(seconds=seconds)


def pacer_at(when, **overrides):
    clock = FakeClock(when)
    return Pacer(settings(**overrides), sleep=clock.sleep, clock=clock, log=lambda m: None), clock


def at(hour, minute=0, day=10):
    return dt.datetime(2026, 12, day, hour, minute, tzinfo=IST)


def test_default_timetable_is_four_half_hour_sessions_three_hours_apart():
    pacer, _ = pacer_at(at(8))
    assert [(s.strftime("%H:%M"), e.strftime("%H:%M")) for s, e in pacer.windows_for(at(8).date())] == [
        ("09:00", "09:30"), ("12:30", "13:00"), ("16:00", "16:30"), ("19:30", "20:00")]


@pytest.mark.parametrize("hour, minute, inside", [
    (8, 59, False), (9, 0, True), (9, 29, True), (9, 30, False), (12, 45, True), (19, 59, True), (20, 0, False),
])
def test_in_session(hour, minute, inside):
    pacer, _ = pacer_at(at(hour, minute))
    assert pacer.in_session() is inside


def test_waits_for_the_next_session_today_and_tomorrow():
    pacer, clock = pacer_at(at(9, 45))
    pacer.wait_for_session()
    assert clock.now == at(12, 30)

    pacer, clock = pacer_at(at(21))
    pacer.wait_for_session()
    assert clock.now == at(9, 0, day=11)


def test_session_past_midnight_counts():
    pacer, _ = pacer_at(at(0, 10, day=11), first_session_at=(23, 0), session_minutes=90, sessions_per_day=1)
    assert pacer.in_session()


def test_daily_limit_waits_for_the_first_session_tomorrow():
    pacer, clock = pacer_at(at(12, 40))
    pacer.wait_for_next_day()
    assert clock.now == at(9, 0, day=11)


def test_profiles_start_two_minutes_apart_including_fetch_time():
    pacer, clock = pacer_at(at(9, 0))
    pacer.profile_started()
    clock.now += dt.timedelta(seconds=45)  # the fetch itself
    pacer.between_profiles()
    assert clock.now == at(9, 2)


def test_long_sleeps_refresh_the_lock():
    pacer, _ = pacer_at(at(9, 45))
    ticks = []
    pacer.on_tick = lambda: ticks.append(1)
    pacer.wait_for_session()  # 2 h 45 min, in 5-minute chunks
    assert len(ticks) == 33


def test_settings_from_env(monkeypatch):
    for key, value in {"FIRST_SESSION_AT": "10:15", "SESSION_MINUTES": "45", "SESSION_GAP_MINUTES": "120",
                       "SESSIONS_PER_DAY": "3", "PROFILE_INTERVAL_SECONDS": "110-130"}.items():
        monkeypatch.setenv(key, value)
    monkeypatch.delenv("DAILY_PROFILE_LIMIT", raising=False)
    loaded = load_settings()
    assert loaded.first_session_at == (10, 15)
    assert (loaded.session_minutes, loaded.session_gap_minutes, loaded.sessions_per_day) == (45, 120, 3)
    assert loaded.daily_limit == 68  # 3 sessions x 45 min at one profile per 2 min


def test_defaults_give_about_a_profile_a_minute(monkeypatch):
    for key in ("FIRST_SESSION_AT", "SESSION_MINUTES", "SESSION_GAP_MINUTES", "SESSIONS_PER_DAY",
                "PROFILE_INTERVAL_SECONDS", "DAILY_PROFILE_LIMIT"):
        monkeypatch.delenv(key, raising=False)
    loaded = load_settings()
    assert loaded.profile_interval_seconds == (50, 70)
    assert loaded.daily_limit == 120  # 4 sessions x 30 min at one profile a minute


@pytest.mark.parametrize("key, value", [
    ("FIRST_SESSION_AT", "25:00"), ("SESSION_MINUTES", "0"), ("SESSIONS_PER_DAY", "10"),
    ("PROFILE_INTERVAL_SECONDS", "140-100"),
])
def test_bad_settings_are_rejected(monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    with pytest.raises(ConfigError):
        load_settings()
