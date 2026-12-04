# r8 Launch Kit

Ready-to-post launch copy for X/Twitter, Hacker News (Show HN), and `r/selfhosted`.

---

## 1. X / Twitter Launch Thread

**Tweet 1 (Hook)**
Stop paying $59/mo for Senja or $70/mo for Testimonial.to just to embed customer quotes on your landing page.

Today I'm open-sourcing **r8** — a self-hostable Wall of Love & testimonial collection engine you can deploy in 60 seconds.

AGPL-3.0. Zero-config SQLite. 1-line `<script>` embed. 🧵👇

**Tweet 2 (The Problem)**
Every indie SaaS pays $500–$840/year for testimonial widgets that are basically:
- a collection form
- a moderation inbox
- an iframe/script embed

When you cancel, your Wall of Love disappears from your pricing page. Your customer proof shouldn't be held hostage behind SaaS rent.

**Tweet 3 (What r8 ships on Day 1)**
What's inside `r8` right now:
• Shareable `/collect/[slug]` forms with guided prompts, 1–5★ ratings & video/voice clip uploads
• Social importer for X, LinkedIn & Product Hunt URLs (fxtwitter/oEmbed + manual fallback)
• Moderation inbox (Pending → Approved → Featured → Archived)
• 4 embeddable layouts: Masonry Wall, Infinite Marquee, Single Spotlight & Compact Proof Pill

**Tweet 4 (1-Line Embed)**
Embedding takes literally one tag:

```html
<script
  src="https://your-r8-host/widget.js"
  data-project="demo"
  data-layout="masonry"
  data-theme="dark"
  async
></script>
```

Auto-resizing iframe, strict XSS & `javascript:` URL sanitization, and pending quotes never leak to public widgets.

**Tweet 5 (Stack & Open Core)**
Built with Next.js App Router, TypeScript, Tailwind CSS, and SQLite (`better-sqlite3`) so `docker compose up` works in under a minute — plus a full PostgreSQL schema when you scale.

Free forever to self-host (AGPL-3.0). Managed Cloud Pro ($19/mo) for white-label & custom domains.

Live demo: https://r8.jeezlabs.io
GitHub: https://github.com/jh1nresh/r8-oss

---

## 2. Show HN Post

**Title:**
Show HN: r8 – Open-source Senja / Testimonial.to alternative (Wall of Love + forms)

**Body:**
Hi HN,

I built **r8** (https://r8.jeezlabs.io · https://github.com/jh1nresh/r8-oss), an open-source, self-hostable alternative to Senja ($29–$59/mo) and Testimonial.to ($50–$70/mo).

I got tired of paying ~$60/month to collect customer testimonials and render a masonry grid on a marketing site, so I built a lightweight Next.js + SQLite app you can run in a single Docker container.

Key pieces:
- **Public collection forms (`/collect/[slug]`)**: Guided prompt questions, 1–5 star ratings, written quotes, and optional video URL or browser voice/video clip upload. All public submissions enter a `pending` state.
- **Social importer**: Paste an X/Twitter, LinkedIn, or Product Hunt link (tries fxtwitter + Twitter oEmbed, with a clean editable fallback) to turn social mentions into cards with source badges.
- **Moderation inbox & Widget Studio (`/dashboard`)**: Approve, feature, tag, edit, or archive quotes; customize layout (Masonry, Infinite Marquee, Spotlight Carousel, Compact Social Proof Pill), light/dark theme, accent color, and corner radius.
- **1-line embed (`/widget.js` + `/embed/[projectSlug]`)**: Auto-resizing iframe loader. Public widget queries strictly filter `status = 'approved'` and every input field/URL is sanitized server-side (rejecting `javascript:`, `data:`, and HTML tags).
- **Zero-config SQLite + Postgres schema**: Boots immediately with realistic seed data (`npm run dev` or `docker compose up`), with PostgreSQL schema parity in `db/schema.postgres.sql`.

Licensed under AGPL-3.0 with a clean Open-Core boundary in `ee/` (white-label badge removal, custom domains, auto-sync).

Would love feedback on the embed ergonomics, sanitization rules, or anything else you'd want before migrating off Senja/Testimonial.to!

---

## 3. r/selfhosted Post

**Title:**
I built r8: an open-source, self-hosted alternative to Senja & Testimonial.to (Docker + SQLite, 1-line Wall of Love embed)

**Body:**
Hey r/selfhosted!

If you run a SaaS, agency, or indie product, you've probably seen tools like Senja ($29–$59/mo) and Testimonial.to ($50–$70/mo) for collecting customer testimonials and embedding a "Wall of Love".

I built **r8** so you can self-host the entire thing on a $4 VPS, Coolify, or homelab in under a minute.

**Live demo:** https://r8.jeezlabs.io
**Repo:** https://github.com/jh1nresh/r8-oss (AGPL-3.0)

**What it includes:**
- **1-command Docker setup:** `docker compose up -d` — uses SQLite out of the box with persistent volumes (`data/` and `uploads/`), plus an optional `--profile postgres` setup.
- **Shareable collection links (`/collect/demo`):** Star rating, guided prompts, written quote, and optional video/audio clip upload stored locally (or S3-compatible).
- **Social Import:** Bring in X/Twitter, LinkedIn, and Product Hunt posts with source badges.
- **Widget Studio:** Live preview for Masonry Grid, Infinite Marquee, Spotlight Carousel, and a compact Social Proof Pill in light or dark mode, outputting a single `<script>` tag.
- **Hardened by default:** All submissions start in `pending` moderation (never exposed publicly until approved) and all user text/URLs are strictly sanitized against XSS and `javascript:` URLs.

Happy to answer any questions about self-hosting, Docker config, or roadmap!
