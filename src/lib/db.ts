import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const globalForDb = globalThis as unknown as {
  __r8Db?: Database.Database;
  __r8DbPath?: string;
};

export function resolveDbPath(): string {
  if (process.env.R8_DB_PATH?.trim()) return process.env.R8_DB_PATH.trim();
  if (process.env.VERCEL) return "/tmp/r8/r8.db";
  return path.join(process.cwd(), "data", "r8.db");
}

function runMigrations(db: Database.Database): void {
  db.pragma("journal_mode = WAL");
  db.pragma("synchronous = NORMAL");
  db.pragma("foreign_keys = ON");
  db.pragma("temp_store = MEMORY");
  db.pragma("cache_size = -16000");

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
      allow_video INTEGER NOT NULL DEFAULT 1 CHECK (allow_video IN (0, 1)),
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
      featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
      source TEXT NOT NULL DEFAULT 'form' CHECK (source IN ('form', 'x', 'linkedin', 'producthunt', 'manual')),
      source_url TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL CHECK (typeof(rating) = 'integer' AND rating >= 1 AND rating <= 5),
      quote TEXT NOT NULL CHECK (length(trim(quote)) >= 5),
      author_name TEXT NOT NULL CHECK (length(trim(author_name)) >= 1),
      author_role TEXT NOT NULL DEFAULT '',
      author_company TEXT NOT NULL DEFAULT '',
      author_handle TEXT NOT NULL DEFAULT '',
      author_avatar_url TEXT NOT NULL DEFAULT '',
      media_url TEXT NOT NULL DEFAULT '',
      media_type TEXT NOT NULL DEFAULT 'none' CHECK (media_type IN ('none', 'video', 'audio')),
      tags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (status = 'approved' OR featured = 0),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (form_id) REFERENCES collection_forms(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_testimonials_project_status
      ON testimonials (project_id, status, featured DESC, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_testimonials_project_stats
      ON testimonials (project_id, status, featured, rating);

    CREATE INDEX IF NOT EXISTS idx_collection_forms_project
      ON collection_forms (project_id);
  `);
}

type SeedRow = [
  id: string,
  formId: string | null,
  status: string,
  featured: number,
  source: string,
  sourceUrl: string,
  rating: number,
  quote: string,
  authorName: string,
  authorRole: string,
  authorCompany: string,
  authorHandle: string,
  tags: string[],
  days: number,
];

const STARTER_TESTIMONIALS: SeedRow[] = [
  [
    "tst_01", "form_demo", "approved", 1, "x",
    "https://x.com/marcuschen_dev/status/1890123456789", 5,
    "Cancelled our $59/mo Senja plan this morning and moved 84 customer quotes to a self-hosted r8 container on Hetzner. One script tag, sub-40ms load time, and our Wall of Love actually matches our typography now.",
    "Marcus Chen", "Co-founder", "Kestrel DB", "@marcuschen_dev",
    ["migration", "self-hosted", "speed"], 1,
  ],
  [
    "tst_02", "form_demo", "approved", 1, "form", "", 5,
    "We swapped our static testimonials grid for the r8 Masonry widget right above our pricing table. Trial-to-paid conversion jumped 14% in the first two weeks because buyers could actually verify real founders from X and LinkedIn.",
    "Elena Rostova", "Head of Growth", "Linearity Labs", "@erostova",
    ["conversion", "widget", "pricing-page"], 3,
  ],
  [
    "tst_03", null, "approved", 1, "producthunt",
    "https://www.producthunt.com/posts/r8-wall-of-love", 5,
    "Finally an open-source Testimonial.to alternative that doesn't feel like a half-finished weekend repo. The collection form feels editorial, moderation is instant, and the marquee embed looks razor sharp in dark mode.",
    "Devon Brooks", "Design Engineer", "Atelier Cloud", "@devonb",
    ["design", "dark-mode", "open-source"], 5,
  ],
  [
    "tst_04", null, "approved", 0, "linkedin",
    "https://www.linkedin.com/posts/priya-nair-saas-proof", 5,
    "Our marketing team used to spend $70/month just to embed twelve quotes and a couple of Loom clips. With r8 we own the SQLite database, run backups alongside our app, and every single customer story goes through clean moderation first.",
    "Priya Nair", "VP of Marketing", "Verve Analytics", "in/priyanair",
    ["roi", "moderation", "ownership"], 7,
  ],
  [
    "tst_05", "form_demo", "approved", 0, "x",
    "https://x.com/tomasz_ships/status/1889444222111", 5,
    "The single-line widget.js embed auto-resized inside our Next.js docs site with zero layout shift. Literally took 90 seconds from docker compose up to live social proof.",
    "Tomasz Kowalski", "Founder", "DeployFast", "@tomasz_ships",
    ["dx", "docker", "widget"], 9,
  ],
  [
    "tst_06", "form_demo", "approved", 1, "form", "", 5,
    "Sent our /collect/demo link to 20 power users right after shipping v2. Got 13 heartfelt quotes back in 24 hours—the guided prompt questions eliminate writer's block completely.",
    "Hannah Lindqvist", "Product Lead", "Nordic Studio", "@hannahlind",
    ["collection-form", "prompts"], 12,
  ],
  [
    "tst_07", null, "approved", 0, "x",
    "https://x.com/samirpatel_io/status/1887001928374", 4,
    "Imported 15 tweets from our launch week using the social importer. Love that it sanitizes everything strictly and lets us switch between Spotlight Carousel and Minimal Badge on the fly.",
    "Samir Patel", "CTO", "QuillMetrics", "@samirpatel_io",
    ["social-import", "security"], 15,
  ],
  [
    "tst_08", "form_beta", "approved", 0, "linkedin",
    "https://www.linkedin.com/posts/claire-dubois-oss", 5,
    "Zero vendor lock-in was our main requirement for SOC2 & GDPR compliance. r8 lets us host all customer quotes and media uploads in our own EU cluster while keeping the UI genuinely delightful.",
    "Claire Dubois", "Engineering Manager", "Bastion Pay", "in/clairedubois",
    ["compliance", "self-hosted", "eu"], 18,
  ],
  [
    "tst_pending_01", "form_demo", "pending", 0, "form", "", 5,
    "Just deployed r8 on Coolify in under two minutes. Replacing our legacy testimonial widget saved us $600/year immediately, and the compact proof badge fits right into our checkout flow.",
    "Noah Takahashi", "Indie Hacker", "Briefcase.app", "@noahtakahashi",
    ["coolify", "indie"], 0,
  ],
  [
    "tst_pending_02", "form_demo", "pending", 0, "x",
    "https://x.com/sofia_builds/status/1891999111222", 5,
    "Best-looking open-source widget studio I've seen this year. Toggle light/dark, tweak corner radius, copy one script tag, done.",
    "Sofia Alvarez", "Founder", "Formcraft", "@sofia_builds",
    ["widget-studio", "launch"], 0,
  ],
  [
    "tst_archived_01", "form_demo", "archived", 0, "manual", "", 3,
    "Internal test quote from staging — archived after verifying moderation workflow.",
    "Staging QA", "Test Account", "r8 Internal", "",
    ["internal"], 20,
  ],
];

function seedStarterData(db: Database.Database): void {
  const existing = db.prepare("SELECT COUNT(*) as count FROM projects").get() as { count: number };
  if (existing.count > 0) return;

  const now = Date.now();
  const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

  const tx = db.transaction(() => {
    db.prepare(
      "INSERT INTO projects (id, slug, name, tagline, accent_color, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run("proj_demo", "demo", "r8", "Open-source Wall of Love & testimonial engine", "#1D4ED8", daysAgo(45));

    const insertForm = db.prepare(`
      INSERT INTO collection_forms (
        id, project_id, slug, title, subtitle, prompts_json,
        thank_you_message, allow_video, accent_color, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertForm.run(
      "form_demo", "proj_demo", "demo", "Share your experience with r8",
      "Takes 45 seconds. Honest, specific notes help other founders decide whether to switch.",
      JSON.stringify([
        "What were you using before r8 (or why did you look for a testimonial tool)?",
        "What changed after embedding your Wall of Love?",
        "Would you recommend r8 to another founder or developer?",
      ]),
      "Your testimonial is in our moderation queue and will be live on the Wall of Love shortly.",
      1, "#1D4ED8", daysAgo(40), daysAgo(2)
    );
    insertForm.run(
      "form_beta", "proj_demo", "self-host-stories", "Self-hosting stories",
      "Running r8 on your own VPS, Railway, or Coolify? Share how setup went.",
      JSON.stringify([
        "Where are you hosting r8 (Docker, Fly.io, Coolify, VPS)?",
        "How long did it take from git clone to your first live widget?",
      ]),
      "Thank you for sharing your self-host setup.",
      1, "#171717", daysAgo(14), daysAgo(1)
    );

    const insertTestimonial = db.prepare(`
      INSERT INTO testimonials (
        id, project_id, form_id, status, featured, source, source_url,
        rating, quote, author_name, author_role, author_company, author_handle,
        author_avatar_url, media_url, media_type, tags_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of STARTER_TESTIMONIALS) {
      const ts = daysAgo(r[13]);
      insertTestimonial.run(
        r[0], "proj_demo", r[1], r[2], r[3], r[4], r[5], r[6], r[7],
        r[8], r[9], r[10], r[11], "", "", "none", JSON.stringify(r[12]), ts, ts
      );
    }
  });
  tx();
}

export function getDb(): Database.Database {
  const targetPath = resolveDbPath();
  if (globalForDb.__r8Db && globalForDb.__r8DbPath === targetPath) return globalForDb.__r8Db;
  if (globalForDb.__r8Db) {
    try { globalForDb.__r8Db.close(); } catch { /* ignore */ }
  }
  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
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
    try { globalForDb.__r8Db.close(); } catch { /* ignore */ }
    globalForDb.__r8Db = undefined;
    globalForDb.__r8DbPath = undefined;
  }
}
