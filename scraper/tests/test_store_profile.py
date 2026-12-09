"""How a fetched page is stored: validity checks and withdrawn consent."""

import mongomock
import pytest

from alumni_scraper.runner import _store_profile
from alumni_scraper.sources import SourceRow
from alumni_scraper.store import DONE, FAILED, Store


def capture(name="Aarav Mehta", experience=True):
    return {
        "topCard": {"name": name, "headline": "SDE", "location": "Bengaluru, Karnataka, India", "lines": []},
        "sections": {
            "experience": {"found": experience, "entries": [
                {"lines": ["SDE", "Google · Full-time", "Jan 2022 - Present · 3 yrs"], "children": []}
            ] if experience else []},
            "education": {"found": experience, "entries": []},
            "skills": {"found": False, "entries": []},
        },
    }


@pytest.fixture
def store():
    s = Store(mongomock.MongoClient(tz_aware=True)["test"])
    s.ensure_indexes()
    s.import_rows([SourceRow("a.xlsx", "S", 2, "aarav", {})])
    return s


def test_stores_a_complete_capture(store):
    assert _store_profile(store, "aarav", capture(), print) is True
    assert store.alumni.find_one({"linkedinSlug": "aarav"})["role"] == "SDE"
    assert store.queue.find_one({"_id": "aarav"})["state"] == DONE


def test_incomplete_capture_keeps_the_last_usable_snapshot(store):
    _store_profile(store, "aarav", capture(), print)
    assert _store_profile(store, "aarav", capture(experience=False), print) is False
    assert store.snapshots.find_one({"_id": "aarav"})["raw"]["sections"]["experience"]["found"] is True
    assert store.rejected.count_documents({"_id": "aarav"}) == 1
    assert store.queue.find_one({"_id": "aarav"})["state"] == FAILED
    assert store.alumni.find_one({"linkedinSlug": "aarav"})["role"] == "SDE"


def test_nothing_is_written_once_consent_is_withdrawn(store):
    store.forget(["aarav"])
    assert _store_profile(store, "aarav", capture(), print) is True
    assert store.alumni.count_documents({}) == 0
    assert store.snapshots.count_documents({}) == 0


def test_consent_withdrawn_while_writing_removes_what_was_written(store):
    real_upsert = store.upsert_alumni

    def upsert_then_import_forgets(*args, **kwargs):
        outcome = real_upsert(*args, **kwargs)
        store.forget(["aarav"])  # `import` runs between the write and the re-check
        return outcome

    store.upsert_alumni = upsert_then_import_forgets
    assert _store_profile(store, "aarav", capture(), print) is True
    assert store.alumni.count_documents({}) == 0
    assert store.snapshots.count_documents({}) == 0
    assert store.queue.count_documents({}) == 0
