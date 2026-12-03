import crypto from "crypto";
import { getDb } from "./db";
import {
  sanitizeHexColor,
  sanitizePlainText,
  sanitizePrompts,
  sanitizeQuote,
  sanitizeTags,
  sanitizeUrl,
  validateMediaType,
  validateModerationStatus,
  validateRating,
  validateSlug,
  validateTestimonialSource,
} from "./sanitize";
import type {
  CollectionForm,
  MediaType,
  ModerationStatus,
  Project,
  Testimonial,
  TestimonialSource,
} from "./types";

interface ProjectRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  accent_color: string;
  created_at: string;
}

interface CollectionFormRow {
  id: string;
  project_id: string;
  slug: string;
  title: string;
  subtitle: string;
  prompts_json: string;
  thank_you_message: string;
  allow_video: number;
  accent_color: string;
  created_at: string;
  updated_at: string;
}

interface TestimonialRow {
  id: string;
  project_id: string;
  form_id: string | null;
  status: ModerationStatus;
  featured: number;
  source: TestimonialSource;
  source_url: string;
  rating: number;
  quote: string;
  author_name: string;
  author_role: string;
  author_company: string;
  author_handle: string;
  author_avatar_url: string;
  media_url: string;
  media_type: MediaType;
  tags_json: string;
  created_at: string;
  updated_at: string;
}

function safeJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    accentColor: row.accent_color,
    createdAt: row.created_at,
  };
}

function mapForm(row: CollectionFormRow): CollectionForm {
  return {
    id: row.id,
    projectId: row.project_id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    prompts: safeJsonArray(row.prompts_json),
    thankYouMessage: row.thank_you_message,
    allowVideo: Boolean(row.allow_video),
    accentColor: row.accent_color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTestimonial(row: TestimonialRow): Testimonial {
  return {
    id: row.id,
    projectId: row.project_id,
    formId: row.form_id,
    status: row.status,
    featured: Boolean(row.featured),
    source: row.source,
    sourceUrl: row.source_url,
    rating: row.rating,
    quote: row.quote,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorCompany: row.author_company,
    authorHandle: row.author_handle,
    authorAvatarUrl: row.author_avatar_url,
    mediaUrl: row.media_url,
    mediaType: row.media_type,
    tags: safeJsonArray(row.tags_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

// ─── Projects ────────────────────────────────────────────────────────────────

export function listProjects(): Project[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM projects ORDER BY created_at ASC")
    .all() as ProjectRow[];
  return rows.map(mapProject);
}

export function getProjectBySlug(slug: string): Project | null {
  const cleanSlug = validateSlug(slug);
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM projects WHERE slug = ?")
    .get(cleanSlug) as ProjectRow | undefined;
  return row ? mapProject(row) : null;
}

export function getDefaultProject(): Project {
  const projects = listProjects();
  if (projects.length === 0) {
    throw new Error("No projects found in database");
  }
  return projects[0];
}

// ─── Collection Forms ────────────────────────────────────────────────────────

export function listCollectionForms(projectId?: string): CollectionForm[] {
  const db = getDb();
  const rows = projectId
    ? (db
        .prepare("SELECT * FROM collection_forms WHERE project_id = ? ORDER BY created_at DESC")
        .all(projectId) as CollectionFormRow[])
    : (db
        .prepare("SELECT * FROM collection_forms ORDER BY created_at DESC")
        .all() as CollectionFormRow[]);
  return rows.map(mapForm);
}

export function getCollectionFormBySlug(slug: string): CollectionForm | null {
  const cleanSlug = validateSlug(slug);
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM collection_forms WHERE slug = ?")
    .get(cleanSlug) as CollectionFormRow | undefined;
  return row ? mapForm(row) : null;
}

export interface CreateFormInput {
  projectId?: string;
  slug: string;
  title: string;
  subtitle?: string;
  prompts?: string[];
  thankYouMessage?: string;
  allowVideo?: boolean;
  accentColor?: string;
}

export function createCollectionForm(input: CreateFormInput): CollectionForm {
  const db = getDb();
  const projectId = input.projectId || getDefaultProject().id;
  const slug = validateSlug(input.slug);
  const title = sanitizePlainText(input.title, 120);
  if (!title) throw new Error("Form title is required");

  const existing = db
    .prepare("SELECT id FROM collection_forms WHERE slug = ?")
    .get(slug);
  if (existing) {
    throw new Error(`A collection form with slug "${slug}" already exists`);
  }

  const subtitle = sanitizePlainText(input.subtitle ?? "", 260);
  const prompts = sanitizePrompts(input.prompts ?? []);
  const thankYouMessage =
    sanitizePlainText(input.thankYouMessage ?? "", 320) ||
    "Thank you! Your testimonial has been submitted for review.";
  const allowVideo = input.allowVideo !== false ? 1 : 0;
  const accentColor = sanitizeHexColor(input.accentColor, "#E5482E");
  const now = new Date().toISOString();
  const id = newId("form");

  db.prepare(`
    INSERT INTO collection_forms (
      id, project_id, slug, title, subtitle, prompts_json,
      thank_you_message, allow_video, accent_color, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    projectId,
    slug,
    title,
    subtitle,
    JSON.stringify(prompts),
    thankYouMessage,
    allowVideo,
    accentColor,
    now,
    now
  );

  const created = db
    .prepare("SELECT * FROM collection_forms WHERE id = ?")
    .get(id) as CollectionFormRow;
  return mapForm(created);
}

export interface UpdateFormInput {
  title?: string;
  subtitle?: string;
  prompts?: string[];
  thankYouMessage?: string;
  allowVideo?: boolean;
  accentColor?: string;
}

export function updateCollectionForm(
  slug: string,
  patch: UpdateFormInput
): CollectionForm | null {
  const cleanSlug = validateSlug(slug);
  const existing = getCollectionFormBySlug(cleanSlug);
  if (!existing) return null;

  const title =
    patch.title !== undefined
      ? sanitizePlainText(patch.title, 120)
      : existing.title;
  if (!title) throw new Error("Form title cannot be empty");

  const subtitle =
    patch.subtitle !== undefined
      ? sanitizePlainText(patch.subtitle, 260)
      : existing.subtitle;
  const prompts =
    patch.prompts !== undefined ? sanitizePrompts(patch.prompts) : existing.prompts;
  const thankYouMessage =
    patch.thankYouMessage !== undefined
      ? sanitizePlainText(patch.thankYouMessage, 320) || existing.thankYouMessage
      : existing.thankYouMessage;
  const allowVideo =
    patch.allowVideo !== undefined ? (patch.allowVideo ? 1 : 0) : existing.allowVideo ? 1 : 0;
  const accentColor =
    patch.accentColor !== undefined
      ? sanitizeHexColor(patch.accentColor, existing.accentColor)
      : existing.accentColor;

  const now = new Date().toISOString();
  const db = getDb();

  db.prepare(`
    UPDATE collection_forms
    SET title = ?, subtitle = ?, prompts_json = ?, thank_you_message = ?,
        allow_video = ?, accent_color = ?, updated_at = ?
    WHERE slug = ?
  `).run(
    title,
    subtitle,
    JSON.stringify(prompts),
    thankYouMessage,
    allowVideo,
    accentColor,
    now,
    cleanSlug
  );

  return getCollectionFormBySlug(cleanSlug);
}

export function deleteCollectionForm(slug: string): boolean {
  const cleanSlug = validateSlug(slug);
  const db = getDb();
  const result = db
    .prepare("DELETE FROM collection_forms WHERE slug = ?")
    .run(cleanSlug);
  return result.changes > 0;
}

// ─── Testimonials ────────────────────────────────────────────────────────────

export interface CreateTestimonialInput {
  projectId?: string;
  formId?: string | null;
  status?: ModerationStatus;
  featured?: boolean;
  source?: TestimonialSource;
  sourceUrl?: string;
  rating: number;
  quote: string;
  authorName: string;
  authorRole?: string;
  authorCompany?: string;
  authorHandle?: string;
  authorAvatarUrl?: string;
  mediaUrl?: string;
  mediaType?: MediaType;
  tags?: string[] | string;
}

export function createTestimonial(input: CreateTestimonialInput): Testimonial {
  const db = getDb();
  const projectId = input.projectId || getDefaultProject().id;
  const status = input.status ? validateModerationStatus(input.status) : "pending";
  const featured = input.featured ? 1 : 0;
  const source = validateTestimonialSource(input.source);
  const rating = validateRating(input.rating);

  const quote = sanitizeQuote(input.quote);
  if (quote.length < 5) {
    throw new Error("Testimonial quote must be at least 5 characters");
  }

  const authorName = sanitizePlainText(input.authorName, 100);
  if (!authorName) {
    throw new Error("Author name is required");
  }

  const authorRole = sanitizePlainText(input.authorRole ?? "", 100);
  const authorCompany = sanitizePlainText(input.authorCompany ?? "", 100);
  const authorHandle = sanitizePlainText(input.authorHandle ?? "", 64);

  const sourceUrl = sanitizeUrl(input.sourceUrl ?? "", {
    allowRelativeUpload: false,
    fieldName: "sourceUrl",
  });
  const authorAvatarUrl = sanitizeUrl(input.authorAvatarUrl ?? "", {
    allowRelativeUpload: false,
    fieldName: "authorAvatarUrl",
  });
  const mediaUrl = sanitizeUrl(input.mediaUrl ?? "", {
    allowRelativeUpload: true,
    fieldName: "mediaUrl",
  });

  let mediaType = validateMediaType(input.mediaType);
  if (!mediaUrl) {
    mediaType = "none";
  } else if (mediaType === "none") {
    mediaType = /\.(mp3|wav|ogg|m4a|webm)$/i.test(mediaUrl) && mediaUrl.includes("audio")
      ? "audio"
      : "video";
  }

  const tags = sanitizeTags(input.tags ?? []);
  const now = new Date().toISOString();
  const id = newId("tst");

  db.prepare(`
    INSERT INTO testimonials (
      id, project_id, form_id, status, featured, source, source_url,
      rating, quote, author_name, author_role, author_company, author_handle,
      author_avatar_url, media_url, media_type, tags_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    projectId,
    input.formId ?? null,
    status,
    featured,
    source,
    sourceUrl,
    rating,
    quote,
    authorName,
    authorRole,
    authorCompany,
    authorHandle,
    authorAvatarUrl,
    mediaUrl,
    mediaType,
    JSON.stringify(tags),
    now,
    now
  );

  const row = db
    .prepare("SELECT * FROM testimonials WHERE id = ?")
    .get(id) as TestimonialRow;
  return mapTestimonial(row);
}

/**
 * Public submission entry point: ALWAYS forces status = 'pending' and featured = false.
 */
export function submitPublicTestimonial(
  formSlug: string,
  payload: Omit<CreateTestimonialInput, "projectId" | "formId" | "status" | "featured" | "source">
): Testimonial {
  const form = getCollectionFormBySlug(formSlug);
  if (!form) {
    throw new Error("Collection form not found");
  }

  return createTestimonial({
    ...payload,
    projectId: form.projectId,
    formId: form.id,
    status: "pending",
    featured: false,
    source: "form",
  });
}

export function getTestimonialById(id: string): Testimonial | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM testimonials WHERE id = ?")
    .get(id) as TestimonialRow | undefined;
  return row ? mapTestimonial(row) : null;
}

export function listTestimonials(filters: {
  projectId?: string;
  status?: ModerationStatus | "all";
  featured?: boolean;
  search?: string;
} = {}): Testimonial[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.projectId) {
    clauses.push("project_id = ?");
    params.push(filters.projectId);
  }
  if (filters.status && filters.status !== "all") {
    clauses.push("status = ?");
    params.push(validateModerationStatus(filters.status));
  }
  if (filters.featured) {
    clauses.push("featured = 1");
  }
  if (filters.search && filters.search.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      "(LOWER(quote) LIKE ? OR LOWER(author_name) LIKE ? OR LOWER(author_company) LIKE ? OR LOWER(tags_json) LIKE ?)"
    );
    params.push(q, q, q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(
      `SELECT * FROM testimonials ${where} ORDER BY featured DESC, created_at DESC`
    )
    .all(...params) as TestimonialRow[];

  return rows.map(mapTestimonial);
}

/**
 * CRITICAL INVARIANT: Public widget feed MUST ONLY EVER return testimonials with status = 'approved'.
 * Never accepts a status override parameter. Never leaks pending or archived items.
 */
export function listApprovedTestimonialsForWidget(
  projectSlug: string,
  options: { featuredOnly?: boolean; tag?: string } = {}
): { project: Project; testimonials: Testimonial[] } | null {
  const project = getProjectBySlug(projectSlug);
  if (!project) return null;

  const db = getDb();
  const clauses = ["project_id = ?", "status = 'approved'"];
  const params: unknown[] = [project.id];

  if (options.featuredOnly) {
    clauses.push("featured = 1");
  }

  const rows = db
    .prepare(
      `SELECT * FROM testimonials WHERE ${clauses.join(" AND ")} ORDER BY featured DESC, created_at DESC`
    )
    .all(...params) as TestimonialRow[];

  let items = rows.map(mapTestimonial);

  // Defense-in-depth assertion: strip anything not strictly approved
  items = items.filter((t) => t.status === "approved");

  if (options.tag && options.tag.trim()) {
    const targetTag = sanitizePlainText(options.tag, 32).toLowerCase();
    items = items.filter((t) => t.tags.includes(targetTag));
  }

  return { project, testimonials: items };
}

export interface UpdateTestimonialInput {
  status?: ModerationStatus;
  featured?: boolean;
  rating?: number;
  quote?: string;
  authorName?: string;
  authorRole?: string;
  authorCompany?: string;
  authorHandle?: string;
  authorAvatarUrl?: string;
  sourceUrl?: string;
  mediaUrl?: string;
  mediaType?: MediaType;
  tags?: string[] | string;
}

export function updateTestimonial(
  id: string,
  patch: UpdateTestimonialInput
): Testimonial | null {
  const existing = getTestimonialById(id);
  if (!existing) return null;

  const status =
    patch.status !== undefined
      ? validateModerationStatus(patch.status)
      : existing.status;

  // When archiving or moving back to pending, automatically unfeature so archived items stay clean
  const featured =
    patch.featured !== undefined
      ? patch.featured && status === "approved"
        ? 1
        : 0
      : status === "approved" && existing.featured
      ? 1
      : 0;

  const rating =
    patch.rating !== undefined ? validateRating(patch.rating) : existing.rating;

  const quote =
    patch.quote !== undefined ? sanitizeQuote(patch.quote) : existing.quote;
  if (quote.length < 5) {
    throw new Error("Testimonial quote must be at least 5 characters");
  }

  const authorName =
    patch.authorName !== undefined
      ? sanitizePlainText(patch.authorName, 100)
      : existing.authorName;
  if (!authorName) {
    throw new Error("Author name cannot be empty");
  }

  const authorRole =
    patch.authorRole !== undefined
      ? sanitizePlainText(patch.authorRole, 100)
      : existing.authorRole;
  const authorCompany =
    patch.authorCompany !== undefined
      ? sanitizePlainText(patch.authorCompany, 100)
      : existing.authorCompany;
  const authorHandle =
    patch.authorHandle !== undefined
      ? sanitizePlainText(patch.authorHandle, 64)
      : existing.authorHandle;

  const authorAvatarUrl =
    patch.authorAvatarUrl !== undefined
      ? sanitizeUrl(patch.authorAvatarUrl, {
          allowRelativeUpload: false,
          fieldName: "authorAvatarUrl",
        })
      : existing.authorAvatarUrl;

  const sourceUrl =
    patch.sourceUrl !== undefined
      ? sanitizeUrl(patch.sourceUrl, {
          allowRelativeUpload: false,
          fieldName: "sourceUrl",
        })
      : existing.sourceUrl;

  const mediaUrl =
    patch.mediaUrl !== undefined
      ? sanitizeUrl(patch.mediaUrl, {
          allowRelativeUpload: true,
          fieldName: "mediaUrl",
        })
      : existing.mediaUrl;

  const mediaType =
    !mediaUrl
      ? "none"
      : patch.mediaType !== undefined
      ? validateMediaType(patch.mediaType)
      : existing.mediaType === "none"
      ? "video"
      : existing.mediaType;

  const tags =
    patch.tags !== undefined ? sanitizeTags(patch.tags) : existing.tags;

  const now = new Date().toISOString();
  const db = getDb();

  db.prepare(`
    UPDATE testimonials
    SET status = ?, featured = ?, rating = ?, quote = ?, author_name = ?,
        author_role = ?, author_company = ?, author_handle = ?, author_avatar_url = ?,
        source_url = ?, media_url = ?, media_type = ?, tags_json = ?, updated_at = ?
    WHERE id = ?
  `).run(
    status,
    featured,
    rating,
    quote,
    authorName,
    authorRole,
    authorCompany,
    authorHandle,
    authorAvatarUrl,
    sourceUrl,
    mediaUrl,
    mediaType,
    JSON.stringify(tags),
    now,
    id
  );

  return getTestimonialById(id);
}

export function deleteTestimonial(id: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM testimonials WHERE id = ?").run(id);
  return result.changes > 0;
}

export function getDashboardStats(projectId?: string): {
  total: number;
  approved: number;
  pending: number;
  archived: number;
  featured: number;
  avgRating: number;
} {
  const all = listTestimonials({ projectId, status: "all" });
  const approved = all.filter((t) => t.status === "approved");
  const pending = all.filter((t) => t.status === "pending");
  const archived = all.filter((t) => t.status === "archived");
  const featured = approved.filter((t) => t.featured);
  const avgRating =
    approved.length > 0
      ? Number(
          (
            approved.reduce((acc, item) => acc + item.rating, 0) /
            approved.length
          ).toFixed(2)
        )
      : 5.0;

  return {
    total: all.length,
    approved: approved.length,
    pending: pending.length,
    archived: archived.length,
    featured: featured.length,
    avgRating,
  };
}
