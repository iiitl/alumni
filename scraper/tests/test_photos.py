"""Profile photos in R2: the store, the runner's rules, and the settings."""

import mongomock
import pytest

from alumni_scraper.config import ConfigError, load_settings
from alumni_scraper.photos import PhotoStore
from alumni_scraper.runner import _store_profile
from alumni_scraper.sources import SourceRow
from alumni_scraper.store import Store, utcnow

JPEG = b"\xff\xd8\xff\xe0" + b"photo" * 50


class FakeS3:
    """The few S3 calls PhotoStore makes, kept in a dict."""

    def __init__(self):
        self.objects = {}

    def put_object(self, Bucket, Key, Body, ContentType, CacheControl):
        self.objects[Key] = {"body": Body, "type": ContentType, "cache": CacheControl}

    def list_objects_v2(self, Bucket, Prefix, ContinuationToken=None):
        return {"Contents": [{"Key": key} for key in sorted(self.objects) if key.startswith(Prefix)],
                "IsTruncated": False}

    def delete_objects(self, Bucket, Delete):
        for item in Delete["Objects"]:
            self.objects.pop(item["Key"], None)


@pytest.fixture
def photos():
    return PhotoStore(FakeS3(), "alumni-media", "https://media.example.com/")


def test_save_uploads_and_replaces_the_previous_photo(photos):
    first = photos.save("aarav", JPEG, "image/jpeg")
    assert first.startswith("https://media.example.com/alumni/aarav/") and first.endswith(".jpg")
    stored = next(iter(photos.client.objects.values()))
    assert stored["type"] == "image/jpeg" and "immutable" in stored["cache"]

    second = photos.save("aarav", JPEG + b"new", "image/jpeg")
    assert second != first
    assert len(photos.client.objects) == 1  # the old file is gone


def test_profiles_with_a_common_prefix_stay_separate(photos):
    photos.save("aarav", JPEG, "image/jpeg")
    photos.save("aarav-mehta", JPEG, "image/jpeg")
    assert photos.delete(["aarav"]) == 1
    assert [key.split("/")[1] for key in photos.client.objects] == ["aarav-mehta"]


def test_rejects_what_is_not_a_photo(photos):
    with pytest.raises(ValueError):
        photos.save("aarav", b"<html>", "text/html")
    with pytest.raises(ValueError):
        photos.save("aarav", b"", "image/jpeg")


def test_unicode_slugs_get_valid_urls(photos):
    url = photos.save("élodie-roy", JPEG, "image/jpeg")
    assert "/alumni/%C3%A9lodie-roy/" in url


# ---- the runner -------------------------------------------------------------

def capture(photo_url="https://media.licdn.com/dms/image/v2/X/profile-displayphoto-scale_400_400/0/1"):
    return {
        "topCard": {"name": "Aarav Mehta", "lines": []},
        "photoUrl": photo_url,
        "sections": {"experience": {"found": True, "entries": []}, "education": {"found": True, "entries": []}},
    }


@pytest.fixture
def store(photos):
    s = Store(mongomock.MongoClient(tz_aware=True)["test"])
    s.ensure_indexes()
    s.photos = photos
    s.import_rows([SourceRow("a.xlsx", "S", 2, "aarav", {})])
    return s


def photo_url(store):
    return store.alumni.find_one({"linkedinSlug": "aarav"}).get("photoUrl")


def test_photo_is_copied_to_r2(store):
    assert _store_profile(store, "aarav", capture(), print, (JPEG, "image/jpeg"))
    assert photo_url(store).startswith("https://media.example.com/alumni/aarav/")


def test_failed_download_keeps_the_earlier_photo(store):
    _store_profile(store, "aarav", capture(), print, (JPEG, "image/jpeg"))
    kept = photo_url(store)
    _store_profile(store, "aarav", capture(), print, None)
    assert photo_url(store) == kept
    assert len(store.photos.client.objects) == 1


def test_removed_photo_is_removed_here_too(store):
    _store_profile(store, "aarav", capture(), print, (JPEG, "image/jpeg"))
    _store_profile(store, "aarav", capture(photo_url=None), print, None)
    assert photo_url(store) is None
    assert store.photos.client.objects == {}


def test_claimed_profiles_keep_their_photo(store):
    store.upsert_alumni("aarav", {"name": "Aarav", "photoUrl": "https://media.example.com/own.jpg"}, utcnow())
    store.alumni.update_one({"linkedinSlug": "aarav"}, {"$set": {"verificationStatus": "claimed"}})
    _store_profile(store, "aarav", capture(), print, (JPEG, "image/jpeg"))
    assert photo_url(store) == "https://media.example.com/own.jpg"
    assert store.photos.client.objects == {}


def test_withdrawn_consent_deletes_the_photo(store):
    _store_profile(store, "aarav", capture(), print, (JPEG, "image/jpeg"))
    store.import_rows([], no_consent=["aarav"])
    assert store.photos.client.objects == {}
    assert store.alumni.count_documents({}) == 0


# ---- settings ---------------------------------------------------------------

@pytest.fixture
def no_dotenv(monkeypatch):
    monkeypatch.setattr("alumni_scraper.config.load_dotenv", lambda *args, **kwargs: None)
    for name in ("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"):
        monkeypatch.delenv(name, raising=False)


def test_photos_are_off_without_keys(no_dotenv, monkeypatch):
    monkeypatch.setenv("R2_BUCKET", "alumni-media")  # as in .env.example
    assert load_settings().r2_bucket is None


def test_keys_without_bucket_or_url_are_an_error(no_dotenv, monkeypatch):
    for name in ("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"):
        monkeypatch.setenv(name, "x")
    with pytest.raises(ConfigError, match="R2_BUCKET, R2_PUBLIC_URL"):
        load_settings()
    monkeypatch.setenv("R2_BUCKET", "alumni-media")
    monkeypatch.setenv("R2_PUBLIC_URL", "http://media.example.com")
    with pytest.raises(ConfigError, match="https"):
        load_settings()
    monkeypatch.setenv("R2_PUBLIC_URL", "https://media.example.com")
    assert load_settings().r2_public_url == "https://media.example.com"
