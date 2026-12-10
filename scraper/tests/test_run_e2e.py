"""Runs the whole fetch loop in real Chromium against a local server with LinkedIn-like pages.

This checks extract.js, the browser handling and the runner together. The pages
copy the structure LinkedIn used when this was written (aria-hidden spans,
section anchors, "Show all" links); they can't prove LinkedIn still looks like
this, which is why the first real run should use `run --max 3`.
"""

import threading
from functools import partial
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import mongomock
import pytest

from alumni_scraper.browser import LinkedInBrowser
from alumni_scraper.config import Settings
from alumni_scraper.pacing import Pacer
from alumni_scraper.runner import EXIT_OK, EXIT_RATE_LIMITED, EXIT_SESSION, run
from alumni_scraper.sources import SourceRow
from alumni_scraper.store import NOT_FOUND, Store


def span(text):
    return f'<div><span aria-hidden="true"><!---->{text}<!----></span><span class="visually-hidden">{text}</span></div>'


def li(*lines, children=()):
    sub = f'<div class="sub-components"><ul>{"".join(children)}</ul></div>' if children else ""
    return f"<li><div>{''.join(span(line) for line in lines)}</div>{sub}</li>"


def section(anchor, title, items, show_all=None):
    link = f'<div class="footer"><a href="{show_all}">Show all</a></div>' if show_all else ""
    return (f'<section><div id="{anchor}"></div><h2>{span(title)}</h2>'
            f'<ul>{"".join(items)}</ul>{link}</section>')


GOOGLE = li("Google", "Full-time · 3 yrs 2 mos", "Bengaluru, Karnataka, India", children=[
    li("Software Engineer II", "Jan 2024 - Present · 1 yr", children=[li("Search infrastructure.")]),
    li("Software Engineer", "Full-time", "Oct 2021 - Dec 2023 · 2 yrs 3 mos"),
])
FLIPKART = li("SDE Intern", "Flipkart · Internship", "May 2020 - Jul 2020 · 3 mos", "Bengaluru · On-site")

PROFILE = f"""<!doctype html><html><body><main>
<section>
  <h1>Aarav Mehta</h1>
  <div class="text-body-medium break-words">SDE II at Google | IIITL '21</div>
  <div><span class="text-body-small inline t-black--light break-words">Greater Bengaluru Area</span>
  · <a href="#">Contact info</a></div>
</section>
<section><div id="about"></div><h2>{span("About")}</h2>
  <div class="inline-show-more-text">{span("I build search systems.")}</div></section>
{section("experience", "Experience", [GOOGLE], show_all="/in/aarav-mehta/details/experience/")}
{section("education", "Education", [li("Indian Institute of Information Technology, Lucknow",
    "Bachelor of Technology - BTech, Information Technology", "2017 - 2021")])}
{section("skills", "Skills", [li("Go", "Endorsed by 4 colleagues"), li("Distributed Systems")])}
<div style="height:3000px"></div>
</main></body></html>"""

DETAILS = f"""<!doctype html><html><body><main>
<section><h2>{span("Experience")}</h2><ul>{GOOGLE}{FLIPKART}</ul></section>
</main></body></html>"""


# The current ("sdui") layout, as LinkedIn served it in December 2026: cards with
# id suffixes, entries as [componentkey] blocks, text in <p>, and an inner scroll
# container instead of a scrolling window.
SDUI_ID = "com.linkedin.sdui.profile.card.refACoAAABCDEFGHIJKLMNOPQRSTUV"
SDUI_PROFILE = f"""<!doctype html><html style="height:100%"><body style="height:100%;margin:0;overflow:hidden">
<header style="height:60px"><h2>0 notifications</h2></header>
<main id="workspace" style="height:calc(100% - 60px);overflow:auto">
<section><div id="{SDUI_ID}Topcard"><h2>Riya Sharma</h2><p>She/Her</p><p>Software Developer @blinkit</p>
  <p>Blinkit · Indian Institute of Information Technology Lucknow</p><p>India</p><span>·</span><a href="#">Contact info</a>
</div></section>
<div style="height:1500px"></div>
<div id="profileCardsExperienceOnlyriya" componentkey="profileCardsExperienceOnlyriya"><section>
 <div id="{SDUI_ID}ExperienceTopLevelSection"><div componentkey="card-body">
  <h2 componentkey="ProfileNullStateCardAnchor_Experience">Experience</h2>
  <div>
   <div componentkey="entity-collection-item--68748341">
    <div><div><p>Blinkit</p><p>2 yrs 1 mo</p></div><p>Gurugram, Haryana, India · On-site</p></div>
    <ul>
     <li><div><p>Software Engineer</p><p>Jun 2025 - Present · 1 yr 7 mos</p></div><p>Present</p></li>
     <li><div><p>SDE Intern</p><p>Internship</p><p>Dec 2024 - Jun 2025 · 7 mos</p></div></li>
    </ul>
   </div>
   <div componentkey="entity-collection-item-44041255"><div><p>SDE INTERN</p><p>Fi · Internship</p>
    <p>Aug 2024 - Sep 2024 · 2 mos</p><p>Banglore · On-site</p></div></div>
  </div>
 </div></div>
</section></div>
<section><div id="{SDUI_ID}EducationTopLevelSection"><div componentkey="card-body-2">
 <h2 componentkey="ProfileNullStateCardAnchor_Education">Education</h2>
 <div>
  <div componentkey="a18f9a1e-26e3-424f-afe6-13358aeebb83"><p>Indian Institute of Information Technology Lucknow</p>
   <p>B.TECH, Computer Science</p><p>2021 – 2025</p>
   <a href="/in/riya-sharma/overlay/1/skill-associations-details/"><p>Problem Solving, Teamwork and +7 skills</p></a></div>
  <div componentkey="6b5e4a7b-7dcc-4862-865c-6ee66adfadbd"><p>Surmount International School</p>
   <a href="/in/riya-sharma/overlay/2/skill-associations-details/"><p>Microsoft PowerPoint and +1 skill</p></a></div>
 </div>
</div></div></section>
<section><div id="{SDUI_ID}Skills"><h2 componentkey="ProfileNullStateCardAnchor_Skills">Skills (13)</h2>
 <div><div><span>Go</span><div role="listitem"><a href="#">2 educational experiences</a></div></div>
  <div><span>Distributed Systems</span><div role="listitem"><span>IIIT Lucknow</span></div></div></div>
 <a href="/in/riya-sharma/details/skills/"><span><span>Show all</span></span></a>
</div></section>
<div style="height:1500px"></div>
</main></body></html>"""

# A profile with a photo. The page also shows other people's photos, outside the top card.
PHOTO = "/dms/image/v2/X/profile-displayphoto-scale_{0}_{0}/B1/0/1?e=1&v=beta&t=sig"
SDUI_WITH_PHOTO = SDUI_PROFILE.replace("Riya Sharma", "Kabir Rao").replace(
    f'<section><div id="{SDUI_ID}Topcard">',
    f'<div><a href="/in/someone/"><figure><img src="/dms/image/v2/Y/profile-displayphoto-scale_400_400/C/0/2"></figure></a></div>'
    f'<section><div id="{SDUI_ID}Topcard"><a aria-label="Profile photo" href="#"><figure>'
    f'<img src="{PHOTO.format(100)}" srcset="{PHOTO.format(100)} 100w, {PHOTO.format(200)} 200w, '
    f'{PHOTO.format(400)} 400w, {PHOTO.format(1600)} 1600w"></figure></a>')

# A profile whose education card links to a "Show all" page in the current layout.
SDUI_WITH_EDUCATION_DETAILS = SDUI_PROFILE.replace("Riya Sharma", "Neha Gupta").replace(
    '<p>Surmount International School</p>',
    '<p>Surmount International School</p><a href="/in/neha-gupta/details/education/">Show all</a>')
# The "Show all" page: one card of entries, wrapped like the real page in an outer
# block that also holds the "More profiles for you" panel, then the footer.
SDUI_EDUCATION_DETAILS = f"""<!doctype html><html style="height:100%"><body style="height:100%;margin:0;overflow:hidden">
<main id="workspace" style="height:100%;overflow:auto"><div componentkey="outer-wrapper">
<section><div id="{SDUI_ID}EducationDetailsSection"><div>
 <p>Education</p>
 <div componentkey="e1"><p>Indian Institute of Information Technology Lucknow</p>
  <p>B.Tech, Information Technology</p><p>2022 – 2026</p></div>
 <div componentkey="e2"><p>St. Theresa's Convent School</p><p>Class 12</p><p>2020 – 2022</p><p>Grade: 96%</p></div>
 <div componentkey="e3"><p>Surmount International School</p><p>Class 10</p><p>2020</p></div>
</div></div></section>
<aside><section><h3>More profiles for you</h3>
 <div componentkey="p1"><p>Someone Else</p><p>· 3rd+</p><p>SWE @ PayPal</p></div></section></aside>
</div><div style="height:1500px"></div></main>
<footer><p>About</p><p>Accessibility</p><p>Careers</p></footer></body></html>"""


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _send(self, status, body="", headers=None):
        self.send_response(status)
        headers = {"Content-Type": "text/html; charset=utf-8", **(headers or {})}
        for key, value in headers.items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body if isinstance(body, bytes) else body.encode())

    def do_GET(self):
        routes = {
            "/feed/": (200, "<html><body><main><h1>Feed</h1></main></body></html>"),
            "/in/aarav-mehta/": (200, PROFILE),
            "/in/aarav-mehta/details/experience/": (200, DETAILS),
            "/in/riya-sharma/": (200, SDUI_PROFILE),
            "/in/neha-gupta/": (200, SDUI_WITH_EDUCATION_DETAILS),
            "/in/kabir-rao/": (200, SDUI_WITH_PHOTO),
            "/in/neha-gupta/details/education/": (200, SDUI_EDUCATION_DETAILS),
            "/in/cut-down/": (200, SDUI_PROFILE.split('<div style="height:1500px"></div>')[0] + "</main></body></html>"),
            "/in/ghost/": (404, "<html><body>This page doesn't exist</body></html>"),
            "/in/limited/": (999, ""),
            "/checkpoint/challenge/": (200, "<html><body>Let's do a quick security check</body></html>"),
        }
        if self.path.startswith("/dms/image/"):
            self.server.photo_requests.append(self.path)
            return self._send(200, b"\xff\xd8\xff" + self.path.encode(), {"Content-Type": "image/jpeg"})
        if self.path == "/in/blocked/":
            return self._send(302, headers={"Location": "/checkpoint/challenge/"})
        status, body = routes.get(self.path, (404, "not found"))
        self._send(status, body)


@pytest.fixture(scope="module")
def server():
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    httpd.photo_requests = []
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{httpd.server_address[1]}"
    httpd.shutdown()


@pytest.fixture
def settings(tmp_path):
    session = tmp_path / "session.json"
    session.write_text('{"cookies": [], "origins": []}')
    return Settings(
        mongodb_uri=None, mongodb_db=None, linkedin_email=None, linkedin_password=None,
        session_file=session, headless=True, timezone="Asia/Kolkata",
        first_session_at=(0, 0), session_minutes=24 * 60, session_gap_minutes=0, sessions_per_day=1,
        profile_interval_seconds=(0, 0), daily_limit=50, max_attempts=3, cooldown_hours=24,
    )


@pytest.fixture(scope="module", autouse=True)
def chromium_available():
    from playwright.sync_api import sync_playwright

    try:
        with sync_playwright() as p:
            p.chromium.launch(headless=True).close()
    except Exception as exc:  # pragma: no cover - environment dependent
        pytest.skip(f"Chromium not installed for Playwright: {exc}")


def _run(settings, server, slugs, logs, photos=None):
    store = Store(mongomock.MongoClient(tz_aware=True)["test"])
    store.ensure_indexes()
    store.photos = photos
    store.import_rows([SourceRow("a.xlsx", "S", i + 2, slug, {"batch": "2017-2021"}) for i, slug in enumerate(slugs)])
    pacer = Pacer(settings, sleep=lambda s: None, log=logs.append)
    code = run(settings, store, partial(LinkedInBrowser, settings, base_url=server), pacer, log=logs.append)
    return code, store


def test_fetches_parses_and_stores_profiles(settings, server):
    logs = []
    code, store = _run(settings, server, ["aarav-mehta", "ghost"], logs)
    assert code == EXIT_OK, logs

    doc = store.alumni.find_one({"linkedinSlug": "aarav-mehta"})
    assert doc["name"] == "Aarav Mehta"
    assert doc["headline"] == "SDE II at Google | IIITL '21"
    assert doc["about"] == "I build search systems."
    assert (doc["city"], doc["batch"], doc["branch"]) == ("Bengaluru", 2021, "IT")
    assert (doc["role"], doc["company"]) == ("Software Engineer II", "Google")
    assert doc["verificationStatus"] == "approved"  # it has an IIITL education entry
    # The "Show all" page replaced the shorter list from the main page.
    assert [(e["title"], e["company"]) for e in doc["experience"]] == [
        ("Software Engineer II", "Google"), ("Software Engineer", "Google"), ("SDE Intern", "Flipkart")]
    assert doc["experience"][0]["description"] == "Search infrastructure."
    assert doc["experience"][2]["location"] == "Bengaluru"
    assert doc["education"][0]["isIiitl"] is True
    assert doc["skills"] == ["Go", "Distributed Systems"]

    snapshot = store.snapshots.find_one({"_id": "aarav-mehta"})
    assert snapshot["raw"]["sections"]["experience"]["fromDetailsPage"] is True
    assert store.queue.find_one({"_id": "ghost"})["state"] == NOT_FOUND


def test_rate_limit_stops_and_cools_down(settings, server):
    logs = []
    code, store = _run(settings, server, ["limited"], logs)
    assert code == EXIT_RATE_LIMITED
    assert store.active_cooldown() is not None
    assert store.queue.find_one({"_id": "limited"})["attempts"] == 0
    # A second run refuses to start during the cooldown.
    pacer = Pacer(settings, sleep=lambda s: None, log=logs.append)
    assert run(settings, store, partial(LinkedInBrowser, settings, base_url=server), pacer,
               log=logs.append) == EXIT_RATE_LIMITED


def test_security_check_stops_the_run(settings, server):
    logs = []
    code, store = _run(settings, server, ["blocked"], logs)
    assert code == EXIT_SESSION
    assert store.queue.find_one({"_id": "blocked"})["attempts"] == 0
    assert store.lock_holder() is None


def test_reads_the_current_linkedin_layout(settings, server):
    logs = []
    code, store = _run(settings, server, ["riya-sharma"], logs)
    assert code == EXIT_OK, logs

    doc = store.alumni.find_one({"linkedinSlug": "riya-sharma"})
    assert (doc["name"], doc["headline"]) == ("Riya Sharma", "Software Developer @blinkit")
    assert (doc["location"], doc["city"]) == ("India", "Gurugram")  # city from the current job
    assert (doc["role"], doc["company"], doc["branch"]) == ("Software Engineer", "Blinkit", "CSE")
    assert [(e["title"], e["company"], e["employmentType"], e["location"]) for e in doc["experience"]] == [
        ("Software Engineer", "Blinkit", None, "Gurugram, Haryana, India"),
        ("SDE Intern", "Blinkit", "Internship", "Gurugram, Haryana, India"),
        ("SDE INTERN", "Fi", "Internship", "Banglore"),
    ]
    assert [(e["school"], e["degree"], e["fieldOfStudy"], e["endYear"]) for e in doc["education"]] == [
        ("Indian Institute of Information Technology Lucknow", "B.TECH", "Computer Science", 2025),
        ("Surmount International School", None, None, None),
    ]
    assert doc["iiitlEducationFound"] is True
    assert doc["skills"] == ["Go", "Distributed Systems"]
    snapshot = store.snapshots.find_one({"_id": "riya-sharma"})
    assert snapshot["raw"]["layout"] == "sdui"


def test_cut_down_page_is_a_failure_not_a_half_empty_record(settings, server):
    logs = []
    code, store = _run(settings, server, ["cut-down"], logs)
    assert code == EXIT_OK, logs
    assert store.queue.find_one({"_id": "cut-down"})["state"] == "failed"
    assert store.alumni.count_documents({}) == 0
    assert store.snapshots.count_documents({}) == 0  # never replaces a usable snapshot
    assert store.rejected.find_one({"_id": "cut-down"})["reason"].startswith("Experience and education")


def test_reads_a_show_all_page_in_the_current_layout(settings, server):
    logs = []
    code, store = _run(settings, server, ["neha-gupta"], logs)
    assert code == EXIT_OK, logs
    doc = store.alumni.find_one({"linkedinSlug": "neha-gupta"})
    assert [(e["school"], e["degree"], e["endYear"]) for e in doc["education"]] == [
        ("Indian Institute of Information Technology Lucknow", "B.Tech", 2026),
        ("St. Theresa's Convent School", "Class 12", 2022),
        ("Surmount International School", "Class 10", 2020),
    ]
    assert doc["iiitlEducationFound"] is True


def test_copies_the_profile_photo_not_other_peoples(settings, server):
    from test_photos import FakeS3

    from alumni_scraper.photos import PhotoStore

    photos = PhotoStore(FakeS3(), "alumni-media", "https://media.example.com")
    logs = []
    code, store = _run(settings, server, ["kabir-rao"], logs, photos)
    assert code == EXIT_OK, logs
    doc = store.alumni.find_one({"linkedinSlug": "kabir-rao"})
    assert doc["photoUrl"].startswith("https://media.example.com/alumni/kabir-rao/")
    [stored] = photos.client.objects.values()
    # The largest size up to 400px, from the top card.
    assert b"/X/profile-displayphoto-scale_400_400/" in stored["body"]
