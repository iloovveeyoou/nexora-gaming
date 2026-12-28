# NEXORA — Gaming Beyond (v2)

A premium, fast, PSPKG-inspired gaming discovery directory for **legally free PC, PS5, PS4, PS3, and PS2 games** — featuring bilingual **English (LTR) & Arabic (RTL)** support, instant search & filtering, a **zero-trust server-authenticated Admin Dashboard**, and a **Cloudflare Pages + Pages Functions + D1 + R2** architecture.

> **Legal Notice:** NEXORA indexes only legally free games (official Free-to-Play PlayStation Store / Steam / publisher pages, open-source games, and verified legal homebrew/freeware GitHub repositories). No pirated commercial ROMs, PKGs, or cracked files are hosted or linked.

## Architecture

- **Frontend (zero framework bloat, fast Core Web Vitals):**
  - `index.html`, `assets/styles.css`, `assets/app.js`, `assets/covers.js`
  - Clean sticky PSPKG-inspired navigation (`All`, `PC`, `PS5`, `PS4`, `PS3`, `PS2`, `Saved`, `News`)
  - Instant search (`Ctrl+K` or `/`), genre & license filters, sorting, Grid / compact List view
  - Bilingual AR/EN switcher (`dir="rtl"` / `dir="ltr"`)
  - Safe pure-DOM rendering (zero `innerHTML`) and bespoke geometric SVG fallback covers
  - Fetches live data from `/api/meta` and `/api/games`, with graceful fallback to verified `data/catalog.json` when previewed on static-only hosts (e.g., GitHub Pages)
- **Admin Dashboard (`admin.html`, `assets/admin.css`, `assets/admin.js`):**
  - Strictly server-authenticated via Cloudflare Pages Functions + D1 (refuses frontend-only auth)
  - Manage games, categories, news updates, site settings, R2 cover uploads, and audit logs
- **Backend (`functions/` — Cloudflare Pages Functions):**
  - Public API: `GET /api/games`, `GET /api/games/:slug`, `GET /api/meta`, `GET /api/media/:key`
  - Auth API: `GET /api/auth/status`, `POST /api/auth/setup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - Protected Admin API: `/api/admin/games`, `/api/admin/categories`, `/api/admin/news`, `/api/admin/settings`, `/api/admin/audit`, `/api/admin/upload`
- **Database (`migrations/` — Cloudflare D1 SQLite):**
  - `0001_init.sql`: schema (`users`, `sessions`, `rate_limits`, `categories`, `games`, `news`, `settings`, `audit_logs`)
  - `0002_seed.sql`: 26 verified real games, 9 categories, 3 news items, and initial settings

## Security Controls

- **Zero hardcoded credentials:** First admin account is created once via `/api/auth/setup`, guarded by the `SETUP_TOKEN` environment secret (min 16 chars) and locked permanently once a user exists.
- **Password hashing:** PBKDF2-SHA256 (`100,000` iterations, unique 16-byte CSPRNG salt per user, constant-time comparison).
- **Session management:** 32-byte CSPRNG opaque tokens stored SHA-256 hashed in D1, delivered in `HttpOnly; Secure; SameSite=Strict` cookies with 12-hour TTL.
- **CSRF protection:** Same-origin `Origin` check + per-session `X-CSRF-Token` (rotated on `/api/auth/me` so raw CSRF tokens are never stored at rest).
- **Rate limiting:** D1-backed throttling on `/api/auth/setup`, `/api/auth/login` (per IP and per email), and `/api/admin/*` writes.
- **Input & SQL safety:** Parameterized D1 queries everywhere, strict schema validation, and `https://` allowlist on all external URLs.
- **R2 Upload hardening:** Admin-only, strict PNG/JPEG/WebP MIME allowlist, magic-byte validation, 4 MB max size, random key names, served with `X-Content-Type-Options: nosniff`.
- **HTTP Headers (`_headers` + `_middleware.js`):** Strict `Content-Security-Policy` (no `unsafe-inline` / `unsafe-eval`), HSTS preload, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, CORP.

## Cloudflare Pages Deployment Checklist

1. Connect the `iloovveeyoou/nexora-gaming` GitHub repository to **Cloudflare Pages** (branch `main`, no build command, output directory `/`).
2. Create a **D1 database** named `nexora-gaming-db`, bind it as `DB`, and replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc`.
3. Run migrations:
   ```bash
   wrangler d1 migrations apply nexora-gaming-db --remote
   ```
4. (Optional) Create an **R2 bucket** named `nexora-gaming-media` and bind it as `MEDIA_BUCKET`.
5. Set a strong random **environment secret** `SETUP_TOKEN` (≥ 16 characters) in Cloudflare Pages Settings → Variables and Secrets (Production & Preview).
6. Visit `/admin`, complete the one-time admin account setup using `SETUP_TOKEN`, then optionally remove `SETUP_TOKEN`.
7. In Cloudflare Dashboard → Security: enable **DDoS Protection** (automatic), **WAF Managed Rules**, and **Rate Limiting rules** for `/api/auth/*`.
8. Verify HTTPS, security headers, live `/api/games`, and `/admin` login before retiring the legacy GitHub Pages hosting.
