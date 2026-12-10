# IIITL Alumni Network

A community-built alumni platform for **IIIT Lucknow** — a central hub where current students, alumni, and faculty can connect, verify cohorts, share opportunities, and stay connected. Built by [Axios, IIITL](https://github.com/iiitl/alumni).

---

## Features & Architecture

| Area | Description |
|------|-------------|
| **Home** | Editorial hero, database-driven upcoming events, alumni spotlight, latest MDX dispatches |
| **Directory** | Public basic alumni cards; gated contact/LinkedIn/mentorship details, per-field privacy, URL-shareable filters & server-side search |
| **Dashboards** | Dedicated role dashboards for **Current Students** (`/dashboard/student`), **Alumni** (`/dashboard/alumni`), and **Faculty** (`/dashboard/faculty`) |
| **Events & RSVPs** | MongoDB-backed events with saved RSVPs, `.ics` calendar export, and faculty/admin publishing |
| **Jobs & Referrals** | Database job board where verified members post roles and students request direct referrals |
| **News (MDX)** | Repository-hosted `.mdx` dispatches in `content/news/` with newsletter subscription persistence |
| **Mentorship & Messaging** | Mentor opt-in, privacy-preserving email relays, in-site message threads, block & safety reporting |
| **Gallery** | Reunion & meetup photo albums backed by Cloudflare R2 |
| **Admin & Owner Governance** | Single `.env` owner (`OWNER_EMAIL`) who creates/deletes admins, plus `/admin/alumni` review queue, `/admin/contacts`, `/admin/reports`, and `/admin/audit` |

---

## Local Setup

### Prerequisites

- **Node.js** ≥ 20
- **pnpm** ≥ 10 (`npm install -g pnpm`)
- **MongoDB** (local or Atlas) & **Upstash Redis** (for registration verification & shared rate limits)

### 1 — Install dependencies

```bash
pnpm install
```

### 2 — Configure environment variables

Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL`, and `OWNER_EMAIL`:

```bash
cp .env.example .env.local
```

### 3 — Seed initial events & sample jobs (optional)

```bash
pnpm db:seed
```

### 4 — Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Roles, Verification & Ownership

- **Owner (`OWNER_EMAIL` in `.env`):** A single `@iiitl.ac.in` email holds owner privileges and can create, promote, demote, or delete administrators at `/admin/users`.
- **Admins:** Managed by the owner in MongoDB; review directory claims and verify student & faculty requests in `/admin/users`, approve `/admin/alumni`, manage events, review contact messages & safety reports, and inspect `/admin/audit`.
- **Verification & Claiming Flow:** Signing up requires only email confirmation at first (with `@iiitl.ac.in` roll IDs like `lci2023012` inferring branch, joining year & student/alumni cohort). **Students and faculty are verified only by an admin**: students request verification while claiming their directory profile on `/claim` (no prior verification needed), and faculty submit a verification request to admins from `/dashboard/faculty`.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint across the project |
| `pnpm test` | Run unit tests (`lib/*.test.ts`) |
| `pnpm db:seed` | Seed initial events and sample jobs |
| `pnpm redis:usage` | Report what the Redis instance holds, by kind of key, against its size limit |

---

## Operations & Security

- **Backups & Cron:** See [docs/operations.md](docs/operations.md) for MongoDB backup/restore runbooks and scheduled `/api/cron/requeue-stale` configuration.
- **Rate Limits & Headers:** `proxy.ts` enforces per-IP rate limits, route gating, and nonce-based CSP headers; `next.config.ts` sets security headers; write API routes use `withRateLimit` (`lib/with-ratelimit.ts`); registration emails count against a site-wide cap per hour and per day (`lib/email/quota.ts`).
- **Privacy & Compliance:** See `/privacy`, `/terms`, and [docs/giving-readiness.md](docs/giving-readiness.md).

---

## Redis

The site uses Upstash Redis for the things that have to be shared between server instances and are short-lived. The code talks to it over Upstash's REST API (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), so a plain `redis://` database such as Redis Cloud's won't do. Everything in it is small and expires on its own:

| What | Keys | Size each | Expires after | How many at most |
|------|------|-----------|---------------|------------------|
| Rate limit counters for sign-in, registration, verification and the write API routes (`lib/ratelimit.ts`, `lib/with-ratelimit.ts`) | `@upstash/ratelimit:…` | about 100 bytes | two of their windows (2 minutes to 2 hours) | a few per address, account or IP that tried recently |
| Sign-ups waiting for email verification (`lib/pending-registration.ts`) | `verify_<token>` | about 400 bytes | 24 hours | the daily email cap, 1000 |
| The alumni directory (`lib/cache.ts`) | `cache:directory:v1` | compressed, about 100 bytes per alumnus (280 KB for 3,000); not stored if over 768 KB | 150 seconds | 1 |
| The site-wide email cap (`lib/email/quota.ts`) | two rate limit counters | about 100 bytes | 2 hours, 2 days | 2 |

In normal use that is well under 1 MB. `pnpm redis:usage` prints what an instance really holds.

What is deliberately **not** in Redis:

- **The site-wide request limits** in `proxy.ts`. They are counted in each server's memory, so ordinary traffic costs no Redis commands and can't fill Redis with a key per visitor.
- **The rate limiter's analytics.** They wrote a record per identifier per hour that never expired. If the instance was used before this was turned off, delete the leftovers once with `pnpm redis:usage --purge-analytics`.
- **Anything keyed by what a visitor typed**, such as search results. Every distinct input would be a new key.

When Redis is unreachable or full, rate limits and the directory cache fall back to each server's memory and the site keeps working. Only registration by email stops, since the pending sign-up has nowhere to wait; Google sign-up still works.

The directory cache means a change to the alumni collection shows on the site up to 3 minutes later. `forget("directory:v1")` from `lib/cache.ts` drops the cached copy at once.

Before adding a new kind of key: give it a TTL, bound how many there can be, and add it to the table above and the one in `lib/redis.ts`.

---

## License

This project is open-source under the [MIT License](LICENSE).
