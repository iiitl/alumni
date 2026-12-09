"""Drives a real Chromium through Playwright, signed in with a saved LinkedIn session.

The scraper visits a profile the way a person would: open the page, scroll
through it so the lazy-loaded sections render, and open the "Show all" page for
experience or education only when the profile has more entries than fit on the
main page. Anything that looks like LinkedIn pushing back (a login wall, a
security checkpoint, HTTP 429/999) raises immediately so the run stops instead
of retrying into a ban. It does not try to get past checks: no CAPTCHA solving,
proxy rotation or fingerprint spoofing.
"""

from __future__ import annotations

import os
import random
import re
import time
from pathlib import Path
from typing import Any, Dict, Optional, Tuple
from urllib.parse import unquote, urlparse

from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import Page, Response, sync_playwright

from alumni_scraper.config import Settings
from alumni_scraper.sources import profile_url

LINKEDIN = "https://www.linkedin.com"
EXTRACT_JS = (Path(__file__).parent / "extract.js").read_text(encoding="utf-8")
# Top-level paths LinkedIn sends you to when it wants a sign-in or a security check.
BLOCKED_PATHS = ("/checkpoint", "/authwall", "/login", "/uas/", "/signup", "/signin")
UNAVAILABLE_TEXT = ("this page doesn’t exist", "this page doesn't exist", "profile is not available",
                    "this profile isn’t available", "this profile isn't available")


# The profile's name: an <h1> in the older layout, an <h2> in the top card of the current one.
NAME_SELECTOR = 'main h1, [id^="com.linkedin.sdui.profile.card"][id$="Topcard"] h2'
# Whether the page (or LinkedIn's inner scroll container) is scrolled to the bottom.
AT_BOTTOM_JS = """() => {
  const main = document.querySelector("main");
  const el = main && main.scrollHeight > main.clientHeight + 10 ? main : document.scrollingElement;
  return el.scrollTop + el.clientHeight >= el.scrollHeight - 40;
}"""


class SessionBlocked(Exception):
    """LinkedIn wants the account to sign in again or pass a security check."""


class RateLimited(Exception):
    """LinkedIn answered with 429/999: stop and cool down."""


class ProfileUnavailable(Exception):
    """The profile does not exist or cannot be viewed by this account."""


class FetchError(Exception):
    """The page loaded but the profile could not be read (timeout, missing heading)."""


def _slug_from_url(url: str) -> Optional[str]:
    match = re.search(r"/in/([^/?#]+)", urlparse(url).path)
    return unquote(match.group(1)).lower() if match else None


def _pause(page: Page, low: float, high: float) -> None:
    page.wait_for_timeout(random.uniform(low, high) * 1000)


class LinkedInBrowser:
    """Context manager around one browser and one signed-in LinkedIn session."""

    def __init__(self, settings: Settings, base_url: str = LINKEDIN, require_session: bool = True):
        self.settings = settings
        self.base_url = base_url.rstrip("/")
        self.require_session = require_session
        self._playwright = None
        self._browser = None
        self._context = None
        self.page: Optional[Page] = None

    def __enter__(self) -> "LinkedInBrowser":
        session = self.settings.session_file
        if self.require_session and not session.exists():
            raise SessionBlocked(f"No saved session at {session}. Run `python -m alumni_scraper login` first.")
        self._playwright = sync_playwright().start()
        self._browser = self._playwright.chromium.launch(headless=self.settings.headless)
        self._context = self._browser.new_context(
            storage_state=str(session) if session.exists() else None,
            locale="en-US",  # the parser reads English month names and labels
            timezone_id=self.settings.timezone,
            viewport={"width": 1366, "height": 900},
        )
        self._context.set_default_timeout(30_000)
        self.page = self._context.new_page()
        return self

    def __exit__(self, *exc) -> None:
        try:
            if self._context is not None and self.require_session:
                self.save_session()
        finally:
            if self._browser is not None:
                self._browser.close()
            if self._playwright is not None:
                self._playwright.stop()

    def save_session(self) -> None:
        """Keeps the cookies LinkedIn refreshed during the run."""
        path = self.settings.session_file
        path.parent.mkdir(parents=True, exist_ok=True)
        self._context.storage_state(path=str(path))
        os.chmod(path, 0o600)

    # ---- navigation --------------------------------------------------------

    def _goto(self, url: str) -> Optional[Response]:
        try:
            response = self.page.goto(url, wait_until="domcontentloaded", timeout=45_000)
        except PlaywrightError as exc:
            raise FetchError(f"Could not load {url}: {exc}".splitlines()[0]) from exc
        self._check(response)
        return response

    def _check(self, response: Optional[Response]) -> None:
        if response is not None:
            if response.status in (429, 999):
                raise RateLimited(f"LinkedIn answered HTTP {response.status} for {response.url}")
            if response.status == 404:
                raise ProfileUnavailable("HTTP 404")
            if response.status >= 500:
                raise FetchError(f"LinkedIn answered HTTP {response.status}")
        path = urlparse(self.page.url).path
        if path.startswith(BLOCKED_PATHS):
            raise SessionBlocked(f"LinkedIn redirected to {self.page.url}")
        if path.startswith("/404") or "/in/unavailable" in path:
            raise ProfileUnavailable(f"Redirected to {self.page.url}")

    def _scroll_through(self) -> None:
        """Scrolls down in steps so the lazy-loaded sections render.

        The mouse goes over the profile column first: LinkedIn scrolls an inner
        container (main#workspace) rather than the window, and wheel events over
        the top bar don't move it.
        """
        self.page.mouse.move(random.randint(420, 640), random.randint(420, 620))
        for _ in range(40):
            self.page.mouse.wheel(0, random.randint(450, 850))
            _pause(self.page, 0.5, 1.2)
            if self.page.evaluate(AT_BOTTOM_JS):
                break
        _pause(self.page, 1.5, 3.0)

    def save_debug(self, slug: str) -> Optional[Path]:
        """Keeps a screenshot and the page HTML when a profile can't be read (state/debug/)."""
        try:
            folder = self.settings.session_file.parent / "debug"
            folder.mkdir(parents=True, exist_ok=True, mode=0o700)
            stem = folder / f"{slug}-{int(time.time())}"
            self.page.screenshot(path=f"{stem}.png")
            Path(f"{stem}.html").write_text(self.page.content(), encoding="utf-8")
            return stem
        except Exception:  # debugging aid only; never mask the real error
            return None

    def idle(self) -> None:
        """Leaves LinkedIn before a long sleep, so no tab sits open on it for hours."""
        self.save_session()
        self.page.goto("about:blank")

    def check_session(self) -> None:
        """Opens the feed once, like a person starting a session; fails fast if signed out."""
        self._goto(f"{self.base_url}/feed/")
        _pause(self.page, 3, 7)

    # ---- profiles ----------------------------------------------------------

    def fetch_profile(self, slug: str) -> Dict[str, Any]:
        self._goto(profile_url(slug, self.base_url))
        try:
            self.page.wait_for_selector(NAME_SELECTOR, timeout=20_000)
        except PlaywrightError as exc:
            self._check(None)
            body = (self.page.inner_text("body") or "").lower()
            if any(text in body for text in UNAVAILABLE_TEXT):
                raise ProfileUnavailable("LinkedIn says the profile is not available") from exc
            saved = self.save_debug(slug)
            raise FetchError(f"Profile name never appeared (page saved to {saved})") from exc

        _pause(self.page, 1.5, 3.5)
        self._scroll_through()
        raw = self.page.evaluate(EXTRACT_JS, {"mode": "profile"})

        resolved = _slug_from_url(self.page.url) or slug
        for section in ("experience", "education"):
            info = raw["sections"].get(section) or {}
            href = info.get("showAllHref")
            if not href:
                continue
            _pause(self.page, 4, 10)
            self._goto(href)
            _pause(self.page, 2.0, 4.0)
            self._scroll_through()
            details = self.page.evaluate(EXTRACT_JS, {"mode": "details"})
            info["detailsText"] = details.get("mainText")
            # Only trust the details page when it found at least what the profile page showed.
            if len(details.get("entries") or []) >= len(info.get("entries") or []):
                info["entries"] = details["entries"]
                info["fromDetailsPage"] = True

        raw["requestedSlug"] = slug
        raw["resolvedSlug"] = resolved
        return raw


    def fetch_photo(self, url: Optional[str]) -> Optional[Tuple[bytes, str]]:
        """Downloads the photo a profile showed: from LinkedIn's image CDN, not a page view.

        None when there's no photo or the download fails.
        """
        if not url:
            return None
        try:
            response = self.page.request.get(url, timeout=20_000)
        except PlaywrightError:
            return None
        content_type = response.headers.get("content-type", "")
        if not response.ok or not content_type.startswith("image/"):
            return None
        return response.body(), content_type


def _fill_sign_in_form(page: Page, email: str, password: str) -> None:
    """Fills and submits LinkedIn's sign-in form.

    The current page gives its fields generated ids and keeps a hidden copy of
    each, so they are found by what they are for. The older page had #username,
    #password and a submit button.
    """
    page.locator('#username:visible, input[autocomplete~="username"]:visible').first.fill(email, timeout=5_000)
    page.locator('#password:visible, input[autocomplete="current-password"]:visible').first.fill(
        password, timeout=5_000)
    page.locator("button[type=submit]:visible").or_(
        page.get_by_role("button", name="Sign in", exact=True)).first.click(timeout=5_000)


def interactive_login(settings: Settings, base_url: str = LINKEDIN, wait_minutes: int = 10) -> None:
    """Opens a visible browser at the LinkedIn sign-in page and saves the session once signed in.

    Any verification LinkedIn asks for (email code, 2FA, puzzle) is done by you
    in that window; the scraper only waits for the feed to appear.
    """
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=False)
        context = browser.new_context(locale="en-US", timezone_id=settings.timezone,
                                      viewport={"width": 1366, "height": 900})
        page = context.new_page()
        page.goto(f"{base_url}/login", wait_until="domcontentloaded")
        if settings.linkedin_email and settings.linkedin_password:
            try:
                _fill_sign_in_form(page, settings.linkedin_email, settings.linkedin_password)
            except PlaywrightError:
                print("Could not fill the sign-in form automatically; type your details in the window.")
        print(f"Finish signing in in the browser window. Waiting up to {wait_minutes} minutes for the feed...")
        page.wait_for_url(re.compile(r"/feed/?"), timeout=wait_minutes * 60_000)
        path = settings.session_file
        path.parent.mkdir(parents=True, exist_ok=True)
        context.storage_state(path=str(path))
        os.chmod(path, 0o600)
        browser.close()
    print(f"Signed in. Session saved to {path}")
