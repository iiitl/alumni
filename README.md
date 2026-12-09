# IIITL Alumni Network

A community-built alumni platform for **IIIT Lucknow** — a central hub where graduates and current students can find each other, share opportunities, and stay connected after college. Built by [Axios, IIITL](https://github.com/MrImmortal09/alumni).

> **Project status:** Early — help wanted! See [open issues](https://github.com/MrImmortal09/alumni/issues) to contribute.

---

## Screenshots

> _Screenshots will be added once the UI stabilises. Below are placeholder descriptions of the key pages._

| Page | Description |
|------|-------------|
| **Home** | Hero section, upcoming events, alumni spotlight, latest news |
| **Directory** | Searchable alumni list filtered by batch, branch, company, or city |
| **Events** | Reunions, meetups, and community calls |
| **Jobs board** | Roles and internships shared by IIITL alumni |
| **Giving** | Donate to student innovation funds |

---

## Local Setup

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 8 (`npm install -g pnpm`)
- **Git**

### 1 — Clone the repo

```bash
git clone https://github.com/MrImmortal09/alumni.git
cd alumni
```

### 2 — Install dependencies

```bash
pnpm install
```

### 3 — Configure environment variables

Copy the example file and fill in values (see [Environment Variables](#environment-variables) below):

```bash
cp .env.example .env.local
```

### 4 — Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js dev server with hot-reload |
| `pnpm build` | Production build |
| `pnpm start` | Start production server (requires `pnpm build` first) |
| `pnpm lint` | Run ESLint across the project |
| `pnpm test` | Run the unit tests (`lib/*.test.ts`, Node's built-in test runner) |
| `pnpm redis:usage` | Report what the Redis instance holds, by kind of key, against its size limit |

---

## Running Tests

Unit tests sit next to the code they cover as `lib/*.test.ts` and run on Node's built-in test runner:

```bash
pnpm test
```

Lint checks (which CI enforces) can be run at any time:

```bash
pnpm lint
```

---

## Project Structure

```
alumni/
├── app/                  # Next.js App Router pages & layouts
│   ├── layout.tsx        # Root layout (fonts, Navbar, Footer)
│   ├── page.tsx          # Home page
│   ├── about/
│   ├── directory/
│   ├── events/
│   ├── jobs/
│   ├── news/
│   └── ...
├── components/           # Shared UI primitives
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   └── Section.tsx
├── lib/                  # Data helpers and utilities
└── public/               # Static assets
```

---

## Security

- **Rate limits.** `proxy.ts` limits every request per client IP (pages, API routes, form posts), counted in each server's memory as a backstop. Sign-in, registration and email verification have tighter limits of their own, per IP and per account, next to the code they protect; those are counted in Upstash Redis so they hold across server instances (`lib/ratelimit.ts`). New API routes that write should also be wrapped in `withRateLimit` (`lib/with-ratelimit.ts`). All email the site sends is capped per hour and per day (`lib/email/quota.ts`).
- **Client IP.** Limits per IP are only as good as the address they see. On Vercel it comes from the platform. Elsewhere it is the last `X-Forwarded-For` entry, which is right behind one reverse proxy that appends to that header; behind anything else (Cloudflare, a proxy that sets only `X-Real-IP`, two proxies) set `CLIENT_IP_HEADER` to the header that carries the visitor's address (`lib/client-ip.ts`).
- **Admins.** Admin pages and `/api/admin` routes are open only to signed-in members listed in `ADMIN_EMAILS`. Check with `getAdmin()` from `lib/admin.ts` in every admin page, action and route; never trust a request header for identity.
- **Sign-up.** A verification link alone doesn't create an account: the page it opens asks for the password chosen at registration, so nobody can register someone else's address and have a stray click finish it.
- **Headers.** Every response carries the headers in `next.config.ts`; pages also get a nonce-based Content Security Policy from `proxy.ts`. A new third-party script, font or frame has to be allowed there.

Found a vulnerability? Please report it privately to a maintainer rather than in a public issue.

---

## Redis

The site uses a small Upstash Redis (30 MB) for the things that have to be shared between server instances and are short-lived. Everything in it is small and expires on its own:

| What | Keys | Size each | Expires after | How many at most |
|------|------|-----------|---------------|------------------|
| Rate limit counters for sign-in, registration and verification (`lib/ratelimit.ts`) | `@upstash/ratelimit:…` | about 100 bytes | two of their windows (30 minutes to 2 hours) | a few per address or account that tried recently |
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

## Contributing

Please read **[CONTRIBUTING.md](CONTRIBUTING.md)** before opening a pull request. It covers branch naming, commit style, code style, and how to pick up issues.

---

## License

This project is open-source under the [MIT License](LICENSE).
