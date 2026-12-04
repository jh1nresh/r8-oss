-- r8 PostgreSQL Schema (Production Parity with SQLite)
-- Set DATABASE_URL=postgres://... and DB_DRIVER=postgres when scaling beyond SQLite.

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#1D4ED8',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS collection_forms (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  prompts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  thank_you_message TEXT NOT NULL DEFAULT 'Thank you. Your testimonial has been submitted for review.',
  allow_video BOOLEAN NOT NULL DEFAULT TRUE,
  accent_color TEXT NOT NULL DEFAULT '#1D4ED8',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  form_id TEXT REFERENCES collection_forms(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'archived')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  source TEXT NOT NULL DEFAULT 'form' CHECK (source IN ('form', 'x', 'linkedin', 'producthunt', 'manual')),
  source_url TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  quote TEXT NOT NULL CHECK (length(trim(quote)) >= 5),
  author_name TEXT NOT NULL CHECK (length(trim(author_name)) >= 1),
  author_role TEXT NOT NULL DEFAULT '',
  author_company TEXT NOT NULL DEFAULT '',
  author_handle TEXT NOT NULL DEFAULT '',
  author_avatar_url TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'none' CHECK (media_type IN ('none', 'video', 'audio')),
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status = 'approved' OR featured = FALSE)
);

CREATE INDEX IF NOT EXISTS idx_testimonials_project_status
  ON testimonials (project_id, status, featured DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_testimonials_project_stats
  ON testimonials (project_id, status, featured, rating);

CREATE INDEX IF NOT EXISTS idx_collection_forms_project
  ON collection_forms (project_id);
