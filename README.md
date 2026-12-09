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

- **Rate limits.** `proxy.ts` limits every request per client IP (pages, API routes, form posts), counted in each server's memory as a backstop. Sign-in, registration and email verification have tighter limits of their own, per IP and per account, next to the code they protect; those are counted in Upstash Redis so they hold across server instances (`lib/ratelimit.ts`). New API routes that write should also be wrapped in `withRateLimit` (`lib/with-ratelimit.ts`).
- **Client IP.** Limits per IP are only as good as the address they see. On Vercel it comes from the platform. Elsewhere it is the last `X-Forwarded-For` entry, which is right behind one reverse proxy that appends to that header; behind anything else (Cloudflare, a proxy that sets only `X-Real-IP`, two proxies) set `CLIENT_IP_HEADER` to the header that carries the visitor's address (`lib/client-ip.ts`).
- **Admins.** Admin pages and `/api/admin` routes are open only to signed-in members listed in `ADMIN_EMAILS`. Check with `getAdmin()` from `lib/admin.ts` in every admin page, action and route; never trust a request header for identity.
- **Sign-up.** A verification link alone doesn't create an account: the page it opens asks for the password chosen at registration, so nobody can register someone else's address and have a stray click finish it.
- **Headers.** Every response carries the headers in `next.config.ts`; pages also get a nonce-based Content Security Policy from `proxy.ts`. A new third-party script, font or frame has to be allowed there.

Found a vulnerability? Please report it privately to a maintainer rather than in a public issue.

---

## Contributing

Please read **[CONTRIBUTING.md](CONTRIBUTING.md)** before opening a pull request. It covers branch naming, commit style, code style, and how to pick up issues.

---

## License

This project is open-source under the [MIT License](LICENSE).
