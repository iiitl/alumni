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

---

## Operations & Security

- **Backups & Cron:** See [docs/operations.md](docs/operations.md) for MongoDB backup/restore runbooks and scheduled `/api/cron/requeue-stale` configuration.
- **Rate Limits & Headers:** `proxy.ts` enforces per-IP rate limits, route gating, and nonce-based CSP headers; `next.config.ts` sets security headers; write API routes use `withRateLimit` (`lib/with-ratelimit.ts`).
- **Privacy & Compliance:** See `/privacy`, `/terms`, and [docs/giving-readiness.md](docs/giving-readiness.md).

---

## License

This project is open-source under the [MIT License](LICENSE).
