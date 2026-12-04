# r8 — Open-Source Wall of Love & Testimonial Engine

**Stop paying $59/mo for Senja or $70/mo for Testimonial.to just to collect quotes and embed a Wall of Love.**

`r8` is an open-source (AGPL-3.0), self-hostable testimonial collection platform and embeddable Wall of Love widget engine built with Next.js, TypeScript, Tailwind CSS, and zero-config SQLite (+ PostgreSQL schema parity).

> **Live Demo:** https://r8.jeezlabs.io · **Moderation & Widget Studio:** https://r8.jeezlabs.io/dashboard · **Public Collection Form:** https://r8.jeezlabs.io/collect/demo

![r8 Landing Page & Interactive Wall of Love](./docs/r8-landing-unslop.png)

![r8 Widget Studio & Live Embed Preview](./docs/r8-studio-unslop.png)

---

## Why r8?

| Capability | r8 Self-Hosted | r8 Cloud Pro ($19/mo) | Senja ($29–$59/mo) | Testimonial.to ($50–$70/mo) |
| --- | :---: | :---: | :---: | :---: |
| Unlimited testimonials & forms | Yes | Yes | Capped on Free | Capped on Starter |
| 4 Wall of Love layouts (Masonry, Marquee, Spotlight, Badge) | Yes | Yes | Yes | Yes |
| Guided collection forms + video/audio clips | Yes | Yes | Yes | Yes |
| X / LinkedIn / Product Hunt social import | Yes | Yes | Yes | Yes |
| Moderation inbox (Pending → Approved → Archived) | Yes | Yes | Yes | Yes |
| Full database ownership (SQLite / Postgres) | Yes | Exportable | No | No |
| Remove viral badge + custom domain | `ee/` license | Yes | $59/mo | $70/mo |
| Open-source AGPL-3.0 + 1-min Docker deploy | Yes | Yes | No | No |

---

## 60-Second Quickstart

### Option A: Local Development (Node 22, zero-config SQLite)

```bash
git clone https://github.com/jh1nresh/r8-oss.git
cd r8-oss
npm install
npm run dev
```

Open **http://localhost:3102**:
- `/` — Landing page with live interactive Wall of Love powered by r8 itself
- `/dashboard` — Moderation Inbox, Widget Studio, Social Import, Collection Forms
- `/collect/demo` — Public shareable testimonial collection form
- `/embed/demo` — Standalone Wall of Love embed endpoint

SQLite automatically initializes and seeds realistic starter testimonials on first boot (`data/r8.db`).

### Option B: Docker Compose (1-Minute Self-Hosting)

```bash
docker compose up -d --build
```

Need PostgreSQL for multi-instance production? Start with the `postgres` profile (auto-loads `db/schema.postgres.sql`):

```bash
docker compose --profile postgres up -d
```

---

## 1-Line Embed Snippet

Drop a single `<script>` tag into any HTML, Next.js, Astro, Webflow, or Ghost site. The embed auto-resizes via `postMessage` with zero layout shift:

```html
<script
  src="https://your-r8-host/widget.js"
  data-project="demo"
  data-layout="masonry"
  data-theme="light"
  data-accent="#1D4ED8"
  data-radius="12"
  data-ratings="true"
  data-dates="true"
  async
></script>
```

Supported `data-layout` values:
- `masonry` — Responsive 3-column editorial Masonry Wall
- `marquee` — Infinite horizontal scrolling ribbon (pauses on hover)
- `carousel` — Single Spotlight editorial quote switcher
- `badge` — Compact Social Proof Pill for hero / checkout CTAs

---

## Security & Architecture Invariants

- **Strict XSS & URL Sanitization (`src/lib/sanitize.ts`)**: All user-submitted quotes, names, roles, tags, and URLs are sanitized server-side. `javascript:`, `vbscript:`, `data:`, `file:`, and protocol-relative URLs are rejected.
- **Public Widget Isolation (`src/lib/repository.ts`)**: Public widget queries (`GET /api/widget/[projectSlug]` and `/embed/[projectSlug]`) hard-code `status = 'approved'` and never leak `pending` or `archived` testimonials.
- **Public Submissions Default to `pending`**: Every submission to `/api/forms/[slug]/submit` enters moderation before going live.
- **Safe Media Uploads (`src/lib/storage.ts`)**: Strict MIME allowlist, 25MB cap, path-traversal protection, and clean local/S3 adapter boundary.

---

## Open-Core & Enterprise (`ee/`)

Core `r8` is licensed under **GNU AGPL-3.0** (see [`LICENSE`](./LICENSE)).
Enterprise/Cloud Pro features live cleanly inside [`ee/`](./ee/README.md):
- White-label badge removal (`Collected with r8`)
- Custom widget & form domains
- Automated social mention syncing
- Team seats & approval roles

---

## Verification & Tests

```bash
npm run typecheck   # tsc --noEmit
npm test            # Vitest unit, API, security & property tests
npm run build       # Production Next.js build
```
