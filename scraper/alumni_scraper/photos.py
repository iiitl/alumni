"""Profile photos, copied from LinkedIn into a Cloudflare R2 bucket the website serves.

LinkedIn's photo URLs are signed and expire after a few weeks, so the site can't
link to them. Each photo is stored as alumni/<slug>/<hash>.<ext>: a changed
photo gets a new name, so browsers and the CDN can cache every file forever.
"""

from __future__ import annotations

import hashlib
from typing import Iterable, List, Optional
from urllib.parse import quote

from alumni_scraper.config import Settings

EXTENSIONS = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
MAX_BYTES = 5 * 1024 * 1024
CACHE_CONTROL = "public, max-age=31536000, immutable"


class PhotoStore:
    def __init__(self, client, bucket: str, public_url: str):
        self.client = client
        self.bucket = bucket
        self.public_url = public_url.rstrip("/")

    @classmethod
    def from_settings(cls, settings: Settings) -> Optional["PhotoStore"]:
        """None when R2 isn't configured: photos are then left alone."""
        if not settings.r2_bucket:
            return None
        import boto3

        client = boto3.client(
            "s3",
            endpoint_url=f"https://{settings.r2_account_id}.r2.cloudflarestorage.com",
            aws_access_key_id=settings.r2_access_key_id,
            aws_secret_access_key=settings.r2_secret_access_key,
            region_name="auto",
        )
        return cls(client, settings.r2_bucket, settings.r2_public_url)

    @staticmethod
    def _prefix(slug: str) -> str:
        return f"alumni/{slug}/"

    def save(self, slug: str, data: bytes, content_type: str) -> str:
        """Uploads the photo, removes the person's older ones, and returns its public URL."""
        extension = EXTENSIONS.get(content_type.split(";")[0].strip().lower())
        if extension is None:
            raise ValueError(f"unsupported image type {content_type!r}")
        if not data or len(data) > MAX_BYTES:
            raise ValueError(f"image is empty or larger than {MAX_BYTES} bytes")
        key = f"{self._prefix(slug)}{hashlib.sha256(data).hexdigest()[:16]}.{extension}"
        self.client.put_object(Bucket=self.bucket, Key=key, Body=data,
                               ContentType=f"image/{'jpeg' if extension == 'jpg' else extension}",
                               CacheControl=CACHE_CONTROL)
        self._delete_keys([other for other in self._keys(slug) if other != key])
        return f"{self.public_url}/{quote(key)}"

    def delete(self, slugs: Iterable[str]) -> int:
        """Deletes every photo stored for these profiles."""
        keys = [key for slug in slugs for key in self._keys(slug)]
        self._delete_keys(keys)
        return len(keys)

    def _keys(self, slug: str) -> List[str]:
        keys: List[str] = []
        kwargs = {"Bucket": self.bucket, "Prefix": self._prefix(slug)}
        while True:
            page = self.client.list_objects_v2(**kwargs)
            keys.extend(item["Key"] for item in page.get("Contents", []))
            if not page.get("IsTruncated"):
                return keys
            kwargs["ContinuationToken"] = page["NextContinuationToken"]

    def _delete_keys(self, keys: List[str]) -> None:
        for start in range(0, len(keys), 1000):
            batch = keys[start:start + 1000]
            self.client.delete_objects(
                Bucket=self.bucket, Delete={"Objects": [{"Key": key} for key in batch], "Quiet": True})
