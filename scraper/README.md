# Alumni scraper

Seeds the alumni directory from LinkedIn. It reads the LinkedIn profile URLs in
our alumni spreadsheets, visits each profile with a signed-in LinkedIn account
at a slow, human pace, and writes the results into the same MongoDB the website
reads. It is a separate Python project and never runs as part of the site.

```
spreadsheets ──import──▶ scrape_queue ──run──▶ linkedin_snapshots ──parse──▶ alumni ◀── website
```

## Before you run it

- **LinkedIn's User Agreement forbids automated access.** The account used here
  can be restricted or banned no matter how slowly the scraper goes. Use an
  account you can afford to lose, never someone's personal account.
- The scraper is built to stop rather than push through: it halts on the first
  login wall, security check or HTTP 429/999, and stops after a few failures in
  a row. It does not solve CAPTCHAs, rotate proxies or disguise the browser.
- **A scraped profile with an IIITL education entry goes public right away.**
  The scraper saves it as `verificationStatus: "approved"`, and the website
  lists approved and claimed profiles; everyone in the queue agreed to be
  listed in the alumni form. A profile without that entry may be the wrong
  person, so it is saved as `"pending"` and stays hidden until an admin
  approves it on the website's review page.
- The scraper approves a profile only once. If an admin then rejects it or
  sends it back to pending, later fetches keep refreshing its data but leave
  that decision alone.

## Set up the VM (Ubuntu)

```bash
cd scraper
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m playwright install --with-deps chromium
sudo apt-get install -y xvfb tmux   # a virtual display for the visible browser
cp .env.example .env                # then set MONGODB_URI
chmod 600 .env
```

`MONGODB_URI` must point at the same database as the website's `MONGODB_URI`.
If that URI has no database name in it, set `MONGODB_DB` too.

### Profile photos (optional)

LinkedIn's photo links expire after a few weeks, so the scraper copies each
profile photo into a Cloudflare R2 bucket the website serves. In Cloudflare:
create a bucket, connect a custom domain to it (the bucket's `r2.dev` address
is rate-limited), and create an R2 API token with "Object Read & Write" on that
bucket only. Then set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
`R2_SECRET_ACCESS_KEY`, `R2_BUCKET` and `R2_PUBLIC_URL` (the custom domain) in
`.env`. Without the keys, photos are skipped and the site shows initials.

Only the scraper needs these keys; the website only shows the public URLs.

## Sign in once

The scraper uses a saved browser session (`state/linkedin_session.json`) instead
of signing in on every run. Treat that file like a password.

Sign in on your own computer, where a browser window can open. Your computer
needs the scraper's dependencies and Chromium too (the VM's `.venv` is on the
VM, not here):

```bash
cd scraper
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m playwright install chromium
.venv/bin/python -m alumni_scraper login
```

Finish any verification LinkedIn asks for in the window. If `LINKEDIN_EMAIL` and
`LINKEDIN_PASSWORD` are set in `.env`, the form is filled in for you; otherwise
type them yourself. Then copy the session to the VM:

```bash
ssh vm 'mkdir -p alumni/scraper/state'
scp state/linkedin_session.json vm:alumni/scraper/state/
```

If LinkedIn asks for verification again on the VM (new IP address), sign in on
the VM itself over `ssh -X` (XQuartz on macOS) and run `login` there.

## Run it

```bash
# 1. Check what will be read from the spreadsheets (no database, no LinkedIn).
.venv/bin/python -m alumni_scraper inspect ~/alumni-sheets/

# 2. Queue the profiles. Safe to repeat: re-imports update rows, never duplicate.
.venv/bin/python -m alumni_scraper import ~/alumni-sheets/

# 3. Try three profiles, then look at the records in the `alumni` collection.
xvfb-run -a .venv/bin/python -m alumni_scraper run --max 3

# 4. Run the rest in tmux so it survives logging out.
tmux new -s scraper
xvfb-run -a .venv/bin/python -m alumni_scraper run
```

Step 3 matters: LinkedIn changes its page structure from time to time (the
scraper reads both the current layout and the older one). When a profile can't
be read, a screenshot and the page are saved in `state/debug/`. If the
records look wrong, fix `parse.py` and run `parse` (below). Every visited page is
kept, so fixing the parser never costs another visit.

`run` keeps going until the queue is empty. It fetches only during sessions
(below) and sleeps in between. At the default 120 profiles a day, 1,000 alumni
take about 9 days. To do one programme first, add `--degree btech` (or `mtech`,
`mba`, `msc`, `phd`; repeatable); the run stops when those are done.

| Command | What it does |
| --- | --- |
| `inspect PATHS` | Show the detected columns and LinkedIn URLs in spreadsheets or folders |
| `import PATHS` | Add the profiles to `scrape_queue` |
| `login` | Sign in in a visible browser and save the session |
| `run [--max N] [--degree D]` | Fetch queued profiles at the configured pace, optionally one degree only |
| `parse [--slug S] [--dry-run]` | Rebuild `alumni` records from saved snapshots without visiting LinkedIn |
| `status` | Queue counts, today's usage, cooldown, recent failures |
| `requeue --failed / --not-found / --older-than-days N / --slug S` | Queue profiles again, e.g. to refresh old ones |
| `clear-cooldown` | Allow runs before a rate-limit cooldown ends |

### When it stops

| Exit code | Meaning | What to do |
| --- | --- | --- |
| 0 | Queue finished, or `--max` reached | Nothing |
| 2 | Signed out, or LinkedIn showed a security check | Run `login` again, then `run` |
| 3 | LinkedIn rate-limited the account (or a cooldown is active) | Wait; runs are refused until the cooldown ends (24 h by default) |
| 4 | Three profiles in a row could not be read, or five in a row were unavailable | Check `status`, the pages saved in `state/debug/`, and the account in a normal browser |
| 5 | Another run holds the lock | Only one run may use the account at a time, across all machines |

## Spreadsheets

`.xlsx`, `.xls` and `.csv` are read, every sheet in each file. Columns are
matched by header name (for example "Name", "Roll No", "Passing Year",
"Branch", "Email", "LinkedIn URL"), and the LinkedIn URL is found in any cell of
the row, including cell hyperlinks. Only `linkedin.com/in/...` profile links
can be used. Short `lnkd.in` links and old `/pub/` links are listed by
`inspect` so they can be fixed by hand.

Also read when present: programme ("Program Name"), year of entry, and the
current employer, job title and location alumni wrote in the form (used when
LinkedIn doesn't show them). Phone numbers and other columns are ignored.

**Consent.** If a sheet has a consent column (header containing "consent"),
only rows answering "Yes" are queued. Anyone with a row that doesn't is never
fetched, and `import` deletes anything already stored about them (queue entry,
captures, photo, and alumni record unless they claimed it), under the profile's
old and new URLs alike. A fetch that finishes after the import keeps nothing.

## Schedule

Profiles are fetched only inside sessions on a fixed daily timetable. The
defaults are four half-hour sessions, 3 hours apart: 09:00, 12:30, 16:00 and
19:30 (Asia/Kolkata), at about one profile a minute, so about 120 a day.
Between sessions the browser leaves LinkedIn and the process sleeps. Set these
in `.env`:

| Variable | Default | Meaning |
| --- | --- | --- |
| `TIMEZONE` | `Asia/Kolkata` | Timezone of the timetable |
| `FIRST_SESSION_AT` | `09:00` | Start of the first session each day |
| `SESSION_MINUTES` | `30` | Length of each session |
| `SESSION_GAP_MINUTES` | `180` | Gap between the end of one session and the start of the next |
| `SESSIONS_PER_DAY` | `4` | Sessions per day (all of them must fit in 24 hours) |
| `PROFILE_INTERVAL_SECONDS` | `50-70` | From the start of one profile to the start of the next, random in this range |
| `DAILY_PROFILE_LIMIT` | what the schedule allows (120) | Backstop on profiles per day |
| `MAX_ATTEMPTS` | `3` | Tries per profile before giving up |
| `COOLDOWN_HOURS` | `24` | Pause after LinkedIn rate-limits the account |

Each profile is one page view, plus one more each for experience and education
when the profile has more entries than the main page shows. The feed is also
opened once at the start of each session.

## What gets stored

| Collection | Contents |
| --- | --- |
| `alumni` | What the website reads, one document per person (below) |
| `scrape_queue` | One document per LinkedIn profile: state, attempts, errors, and the spreadsheet rows it came from (name, roll number, batch, branch, email). Private to the scraper |
| `linkedin_snapshots` | The raw data captured from each profile, used by `parse` |
| `rejected_captures` | The latest capture of a profile that was too incomplete to use (no name, or no experience and education), kept for debugging. It never replaces a usable snapshot |
| `scraper_state` | Run lock, daily counters, cooldown |
| `users` | The website's accounts. Touched only for a claimed profile: read for the member's last edits and privacy, written when LinkedIn's newer value replaces theirs (below) |

Photos are stored in R2 as `alumni/<linkedinSlug>/<hash>.jpg`, at up to
400×400. A changed photo gets a new file name, so each file is cached for a
year. When a profile no longer shows a photo (removed, or visible only to the
alumnus's connections), the copy is deleted; a failed download keeps the old one.

An `alumni` document:

```js
{
  linkedinSlug: "aarav-mehta",           // unique (sparse index)
  linkedinUrl: "https://www.linkedin.com/in/aarav-mehta/",
  photoUrl: "https://media.example.com/alumni/aarav-mehta/3f2a….jpg",  // null without a photo
  name, headline, about,
  location: "Bengaluru, Karnataka, India",
  city: "Bengaluru",
  role: "Software Engineer II",          // current position
  company: "Google",
  batch: 2021,                           // graduation year: spreadsheet first, else the IIITL education entry
  degree: "B.Tech",                      // B.Tech | M.Tech | MBA | M.Sc. | PhD
  program: "B. Tech (IT)",               // as written in the spreadsheet
  branch: "IT",                          // B.Tech only: CSE | IT | CSAI | CSB | ECE
  experience: [{ title, company, employmentType, startDate: "2024-01", endDate, current,
                 location, workplaceType, description }],
  education: [{ school, degree, fieldOfStudy, startYear, endYear, grade, isIiitl }],
  skills: ["Go", "Distributed Systems"],
  iiitlEducationFound: true,             // false: check the spreadsheet had the right person
  verificationStatus: "approved",        // pending | approved | claimed | rejected (see below)
  autoApprovedAt,                        // set when the scraper approved it; absent if it never did
  source: "linkedin",
  linkedin: { headline, company, city },           // LinkedIn's latest value of the fields a member can also edit
  linkedinChangedAt: { headline, company, city },  // when the scraper first saw each of those values
  linkedinFetchedAt, createdAt, updatedAt
}
```

The scraper sets `verificationStatus` to `"approved"` when the profile has an
IIITL education entry and is either new or still pending without ever having
been approved by the scraper; otherwise a new profile starts as `"pending"`.
It never changes the status after that.

Re-fetching a profile updates these fields whatever its status, so an approved
profile always shows what LinkedIn had at the last fetch. An admin's manual
edits to a pending or approved profile are overwritten by the next fetch.

A profile with `verificationStatus: "claimed"` belongs to the alumnus, and a
fetch leaves it alone except for the three fields they can also edit on the
website: headline, company and city. For each of those the newer one wins:

- The website records when the member last changed the field
  (`users.profileEditedAt`). The scraper records when LinkedIn's value last
  changed (`linkedinChangedAt`). A fetch that finds the same value as before is
  not a change, so it never undoes a member's edit.
- When LinkedIn's value changed after the member's edit, or the member never
  edited the field, LinkedIn's value replaces theirs, on the listing and on
  their account. When LinkedIn has no value, theirs stays.
- The role is not editable on the website, so it follows LinkedIn whenever the
  company shown is LinkedIn's.
- A company or city the member hides in their privacy settings is never written
  to the listing. The website's model (`models/Alumnus.ts`) declares
`linkedinSlug` as `{ unique: true, sparse: true }`, matching the scraper's index.

## Tests

```bash
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m playwright install chromium
.venv/bin/python -m pytest
```

The tests use an in-memory database and a local server with LinkedIn-like
pages. They never contact LinkedIn.
