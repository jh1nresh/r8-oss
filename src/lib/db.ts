import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const globalForDb = globalThis as unknown as {
  __r8Db?: Database.Database;
  __r8DbPath?: string;
};

export function resolveDbPath(): string {
  if (process.env.R8_DB_PATH?.trim()) {
    return process.env.R8_DB_PATH.trim();
  }
  if (process.env.VERCEL) {
    return "/tmp/r8/r8.db";
  }
  return path.join(process.cwd(), "data", "r8.db");
}

function runMigrations(db: Database.Database): void {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#1D4ED8',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collection_forms (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      prompts_json TEXT NOT NULL DEFAULT '[]',
      thank_you_message TEXT NOT NULL DEFAULT 'Thank you. Your testimonial has been submitted for review.',
      allow_video INTEGER NOT NULL DEFAULT 1,
      accent_color TEXT NOT NULL DEFAULT '#1D4ED8',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      form_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'archived')),
      featured INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'form' CHECK (source IN ('form', 'x', 'linkedin', 'producthunt', 'manual')),
      source_url TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      quote TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL DEFAULT '',
      author_company TEXT NOT NULL DEFAULT '',
      author_handle TEXT NOT NULL DEFAULT '',
      author_avatar_url TEXT NOT NULL DEFAULT '',
      media_url TEXT NOT NULL DEFAULT '',
      media_type TEXT NOT NULL DEFAULT 'none' CHECK (media_type IN ('none', 'video', 'audio')),
      tags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (form_id) REFERENCES collection_forms(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_testimonials_project_status
      ON testimonials (project_id, status, featured DESC, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_collection_forms_project
      ON collection_forms (project_id);
  `);
}

function seedStarterData(db: Database.Database): void {
  const existing = db.prepare("SELECT COUNT(*) as count FROM projects").get() as {
    count: number;
  };
  if (existing.count > 0) return;

  const now = new Date();
  const daysAgo = (n: number) =>
    new Date(now.getTime() - n * 24 * 60 * 60 * 1000).toISOString();

  const insertProject = db.prepare(`
    INSERT INTO projects (id, slug, name, tagline, accent_color, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertProject.run(
    "proj_demo",
    "demo",
    "r8",
    "Open-source Wall of Love & testimonial engine",
    "#1D4ED8",
    daysAgo(45)
  );

  const insertForm = db.prepare(`
    INSERT INTO collection_forms (
      id, project_id, slug, title, subtitle, prompts_json,
      thank_you_message, allow_video, accent_color, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertForm.run(
    "form_demo",
    "proj_demo",
    "demo",
    "Share your experience with r8",
    "Takes 45 seconds. Honest, specific notes help other founders decide whether to switch.",
    JSON.stringify([
      "What were you using before r8 (or why did you look for a testimonial tool)?",
      "What changed after embedding your Wall of Love?",
      "Would you recommend r8 to another founder or developer?",
    ]),
    "Your testimonial is in our moderation queue and will be live on the Wall of Love shortly.",
    1,
    "#1D4ED8",
    daysAgo(40),
    daysAgo(2)
  );

  insertForm.run(
    "form_beta",
    "proj_demo",
    "self-host-stories",
    "Self-hosting stories",
    "Running r8 on your own VPS, Railway, or Coolify? Share how setup went.",
    JSON.stringify([
      "Where are you hosting r8 (Docker, Fly.io, Coolify, VPS)?",
      "How long did it take from git clone to your first live widget?",
    ]),
    "Thank you for sharing your self-host setup.",
    1,
    "#171717",
    daysAgo(14),
    daysAgo(1)
  );

  const insertTestimonial = db.prepare(`
    INSERT INTO testimonials (
      id, project_id, form_id, status, featured, source, source_url,
      rating, quote, author_name, author_role, author_company, author_handle,
      author_avatar_url, media_url, media_type, tags_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const starterTestimonials = [
    {
      id: "tst_01",
      formId: "form_demo",
      status: "approved",
      featured: 1,
      source: "x",
      sourceUrl: "https://x.com/marcuschen_dev/status/1890123456789",
      rating: 5,
      quote:
        "Cancelled our $59/mo Senja plan this morning and moved 84 customer quotes to a self-hosted r8 container on Hetzner. One script tag, sub-40ms load time, and our Wall of Love actually matches our typography now.",
      authorName: "Marcus Chen",
      authorRole: "Co-founder",
      authorCompany: "Kestrel DB",
      authorHandle: "@marcuschen_dev",
      tags: ["migration", "self-hosted", "speed"],
      days: 1,
    },
    {
      id: "tst_02",
      formId: "form_demo",
      status: "approved",
      featured: 1,
      source: "form",
      sourceUrl: "",
      rating: 5,
      quote:
        "We swapped our static testimonials grid for the r8 Masonry widget right above our pricing table. Trial-to-paid conversion jumped 14% in the first two weeks because buyers could actually verify real founders from X and LinkedIn.",
      authorName: "Elena Rostova",
      authorRole: "Head of Growth",
      authorCompany: "Linearity Labs",
      authorHandle: "@erostova",
      tags: ["conversion", "widget", "pricing-page"],
      days: 3,
    },
    {
      id: "tst_03",
      formId: null,
      status: "approved",
      featured: 1,
      source: "producthunt",
      sourceUrl: "https://www.producthunt.com/posts/r8-wall-of-love",
      rating: 5,
      quote:
        "Finally an open-source Testimonial.to alternative that doesn't feel like a half-finished weekend repo. The collection form feels editorial, moderation is instant, and the marquee embed looks razor sharp in dark mode.",
      authorName: "Devon Brooks",
      authorRole: "Design Engineer",
      authorCompany: "Atelier Cloud",
      authorHandle: "@devonb",
      tags: ["design", "dark-mode", "open-source"],
      days: 5,
    },
    {
      id: "tst_04",
      formId: null,
      status: "approved",
      featured: 0,
      source: "linkedin",
      sourceUrl: "https://www.linkedin.com/posts/priya-nair-saas-proof",
      rating: 5,
      quote:
        "Our marketing team used to spend $70/month just to embed twelve quotes and a couple of Loom clips. With r8 we own the SQLite database, run backups alongside our app, and every single customer story goes through clean moderation first.",
      authorName: "Priya Nair",
      authorRole: "VP of Marketing",
      authorCompany: "Verve Analytics",
      authorHandle: "in/priyanair",
      tags: ["roi", "moderation", "ownership"],
      days: 7,
    },
    {
      id: "tst_05",
      formId: "form_demo",
      status: "approved",
      featured: 0,
      source: "x",
      sourceUrl: "https://x.com/tomasz_ships/status/1889444222111",
      rating: 5,
      quote:
        "The single-line widget.js embed auto-resized inside our Next.js docs site with zero layout shift. Literally took 90 seconds from docker compose up to live social proof.",
      authorName: "Tomasz Kowalski",
      authorRole: "Founder",
      authorCompany: "DeployFast",
      authorHandle: "@tomasz_ships",
      tags: ["dx", "docker", "widget"],
      days: 9,
    },
    {
      id: "tst_06",
      formId: "form_demo",
      status: "approved",
      featured: 1,
      source: "form",
      sourceUrl: "",
      rating: 5,
      quote:
        "Sent our /collect/demo link to 20 power users right after shipping v2. Got 13 heartfelt quotes back in 24 hours—the guided prompt questions eliminate writer's block completely.",
      authorName: "Hannah Lindqvist",
      authorRole: "Product Lead",
      authorCompany: "Nordic Studio",
      authorHandle: "@hannahlind",
      tags: ["collection-form", "prompts"],
      days: 12,
    },
    {
      id: "tst_07",
      formId: null,
      status: "approved",
      featured: 0,
      source: "x",
      sourceUrl: "https://x.com/samirpatel_io/status/1887001928374",
      rating: 4,
      quote:
        "Imported 15 tweets from our launch week using the social importer. Love that it sanitizes everything strictly and lets us switch between Spotlight Carousel and Minimal Badge on the fly.",
      authorName: "Samir Patel",
      authorRole: "CTO",
      authorCompany: "QuillMetrics",
      authorHandle: "@samirpatel_io",
      tags: ["social-import", "security"],
      days: 15,
    },
    {
      id: "tst_08",
      formId: "form_beta",
      status: "approved",
      featured: 0,
      source: "linkedin",
      sourceUrl: "https://www.linkedin.com/posts/claire-dubois-oss",
      rating: 5,
      quote:
        "Zero vendor lock-in was our main requirement for SOC2 & GDPR compliance. r8 lets us host all customer quotes and media uploads in our own EU cluster while keeping the UI genuinely delightful.",
      authorName: "Claire Dubois",
      authorRole: "Engineering Manager",
      authorCompany: "Bastion Pay",
      authorHandle: "in/clairedubois",
      tags: ["compliance", "self-hosted", "eu"],
      days: 18,
    },
    // Pending moderation items (MUST NOT appear on public widgets until approved)
    {
      id: "tst_pending_01",
      formId: "form_demo",
      status: "pending",
      featured: 0,
      source: "form",
      sourceUrl: "",
      rating: 5,
      quote:
        "Just deployed r8 on Coolify in under two minutes. Replacing our legacy testimonial widget saved us $600/year immediately, and the compact proof badge fits right into our checkout flow.",
      authorName: "Noah Takahashi",
      authorRole: "Indie Hacker",
      authorCompany: "Briefcase.app",
      authorHandle: "@noahtakahashi",
      tags: ["coolify", "indie"],
      days: 0,
    },
    {
      id: "tst_pending_02",
      formId: "form_demo",
      status: "pending",
      featured: 0,
      source: "x",
      sourceUrl: "https://x.com/sofia_builds/status/1891999111222",
      rating: 5,
      quote:
        "Best-looking open-source widget studio I've seen this year. Toggle light/dark, tweak corner radius, copy one script tag, done.",
      authorName: "Sofia Alvarez",
      authorRole: "Founder",
      authorCompany: "Formcraft",
      authorHandle: "@sofia_builds",
      tags: ["widget-studio", "launch"],
      days: 0,
    },
    // Archived item (MUST NOT appear on public widgets)
    {
      id: "tst_archived_01",
      formId: "form_demo",
      status: "archived",
      featured: 0,
      source: "manual",
      sourceUrl: "",
      rating: 3,
      quote: "Internal test quote from staging — archived after verifying moderation workflow.",
      authorName: "Staging QA",
      authorRole: "Test Account",
      authorCompany: "r8 Internal",
      authorHandle: "",
      tags: ["internal"],
      days: 20,
    },
  ];

  const tx = db.transaction(() => {
    for (const item of starterTestimonials) {
      const ts = daysAgo(item.days);
      insertTestimonial.run(
        item.id,
        "proj_demo",
        item.formId,
        item.status,
        item.featured,
        item.source,
        item.sourceUrl,
        item.rating,
        item.quote,
        item.authorName,
        item.authorRole,
        item.authorCompany,
        item.authorHandle,
        "",
        "",
        "none",
        JSON.stringify(item.tags),
        ts,
        ts
      );
    }
  });
  tx();
}

export function getDb(): Database.Database {
  const targetPath = resolveDbPath();

  if (globalForDb.__r8Db && globalForDb.__r8DbPath === targetPath) {
    return globalForDb.__r8Db;
  }

  if (globalForDb.__r8Db) {
    try {
      globalForDb.__r8Db.close();
    } catch {
      // ignore close errors on reset
    }
  }

  if (targetPath !== ":memory:") {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(targetPath);
  runMigrations(db);
  seedStarterData(db);

  globalForDb.__r8Db = db;
  globalForDb.__r8DbPath = targetPath;
  return db;
}

export function closeDbForTests(): void {
  if (globalForDb.__r8Db) {
    try {
      globalForDb.__r8Db.close();
    } catch {
      // ignore
    }
    globalForDb.__r8Db = undefined;
    globalForDb.__r8DbPath = undefined;
  }
}
