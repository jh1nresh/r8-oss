import crypto from "crypto";
import type Database from "better-sqlite3";
import { getDb } from "./db";
import {
  sanitizeHexColor, sanitizePlainText, sanitizePrompts, sanitizeQuote, sanitizeTags,
  sanitizeUrl, validateMediaType, validateModerationStatus, validateRating,
  validateSlug, validateTestimonialSource,
} from "./sanitize";
import type {
  CollectionForm, MediaType, ModerationStatus, Project, Testimonial, TestimonialSource,
} from "./types";

type Row = Record<string, unknown>;

const STATS_SELECT = `
  SELECT
    COUNT(*) AS total,
    COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
    COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
    COALESCE(SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END), 0) AS archived,
    COALESCE(SUM(CASE WHEN status = 'approved' AND featured = 1 THEN 1 ELSE 0 END), 0) AS featured,
    AVG(CASE WHEN status = 'approved' THEN rating END) AS avg_rating
  FROM testimonials`;

function prepareStatements(db: Database.Database) {
  return {
    dataVersion: db.prepare("PRAGMA data_version").pluck(),
    listProjects: db.prepare("SELECT * FROM projects ORDER BY created_at ASC"),
    projectBySlug: db.prepare("SELECT * FROM projects WHERE slug = ?"),
    listFormsAll: db.prepare("SELECT * FROM collection_forms ORDER BY created_at DESC"),
    listFormsByProject: db.prepare("SELECT * FROM collection_forms WHERE project_id = ? ORDER BY created_at DESC"),
    formBySlug: db.prepare("SELECT * FROM collection_forms WHERE slug = ?"),
    formIdBySlug: db.prepare("SELECT id FROM collection_forms WHERE slug = ?"),
    insertForm: db.prepare(
      `INSERT INTO collection_forms (id, project_id, slug, title, subtitle, prompts_json, thank_you_message, allow_video, accent_color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ),
    updateForm: db.prepare(
      `UPDATE collection_forms SET title = ?, subtitle = ?, prompts_json = ?, thank_you_message = ?, allow_video = ?, accent_color = ?, updated_at = ? WHERE slug = ?`
    ),
    deleteForm: db.prepare("DELETE FROM collection_forms WHERE slug = ?"),
    insertTestimonial: db.prepare(
      `INSERT INTO testimonials (id, project_id, form_id, status, featured, source, source_url, rating, quote, author_name, author_role, author_company, author_handle, author_avatar_url, media_url, media_type, tags_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ),
    testimonialById: db.prepare("SELECT * FROM testimonials WHERE id = ?"),
    updateTestimonial: db.prepare(
      `UPDATE testimonials SET status = ?, featured = ?, rating = ?, quote = ?, author_name = ?, author_role = ?, author_company = ?, author_handle = ?, author_avatar_url = ?, source_url = ?, media_url = ?, media_type = ?, tags_json = ?, updated_at = ? WHERE id = ?`
    ),
    deleteTestimonial: db.prepare("DELETE FROM testimonials WHERE id = ?"),
    widgetAll: db.prepare("SELECT * FROM testimonials WHERE project_id = ? AND status = 'approved' ORDER BY featured DESC, created_at DESC"),
    widgetFeatured: db.prepare("SELECT * FROM testimonials WHERE project_id = ? AND status = 'approved' AND featured = 1 ORDER BY created_at DESC"),
    statsAll: db.prepare(STATS_SELECT),
    statsByProject: db.prepare(`${STATS_SELECT} WHERE project_id = ?`),
    listByProjectStatus: db.prepare("SELECT * FROM testimonials WHERE project_id = ? AND status = ? ORDER BY featured DESC, created_at DESC"),
    listByProjectStatusSearch: db.prepare(
      "SELECT * FROM testimonials WHERE project_id = ? AND status = ? AND (quote LIKE ? OR author_name LIKE ? OR author_company LIKE ? OR tags_json LIKE ?) ORDER BY featured DESC, created_at DESC"
    ),
    listAll: db.prepare("SELECT * FROM testimonials ORDER BY featured DESC, created_at DESC"),
  };
}

interface DashboardStats {
  total: number;
  approved: number;
  pending: number;
  archived: number;
  featured: number;
  avgRating: number;
}

interface DbCache {
  epoch: number;
  lastDataVersion: number;
  defaultProject: Project | null;
  projectsBySlug: Map<string, Project | null>;
  formsBySlug: Map<string, CollectionForm | null>;
  widgetFeeds: Map<string, { project: Project; testimonials: Testimonial[] } | null>;
  statsByKey: Map<string, DashboardStats>;
  stmts: ReturnType<typeof prepareStatements>;
}

const dbCaches = new WeakMap<Database.Database, DbCache>();

function getCache(db: Database.Database): DbCache {
  let cache = dbCaches.get(db);
  if (!cache) {
    cache = {
      epoch: 1,
      lastDataVersion: 0,
      defaultProject: null,
      projectsBySlug: new Map(),
      formsBySlug: new Map(),
      widgetFeeds: new Map(),
      statsByKey: new Map(),
      stmts: prepareStatements(db),
    };
    dbCaches.set(db, cache);
  }
  return cache;
}

function syncExternalVersion(cache: DbCache): void {
  const dv = cache.stmts.dataVersion.get() as number;
  if (dv !== cache.lastDataVersion) {
    cache.lastDataVersion = dv;
    cache.defaultProject = null;
    cache.projectsBySlug.clear();
    cache.formsBySlug.clear();
    cache.widgetFeeds.clear();
    cache.statsByKey.clear();
  }
}

function invalidateCache(cache: DbCache, clearForms = false): void {
  cache.epoch += 1;
  cache.widgetFeeds.clear();
  cache.statsByKey.clear();
  if (clearForms) cache.formsBySlug.clear();
}

export function getRepositoryVersionTag(): string {
  const cache = getCache(getDb());
  syncExternalVersion(cache);
  return `${cache.lastDataVersion}-${cache.epoch}`;
}

function safeJsonArray(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw || raw === "[]") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

const mapProject = (r: Row): Project => ({
  id: r.id as string,
  slug: r.slug as string,
  name: r.name as string,
  tagline: r.tagline as string,
  accentColor: r.accent_color as string,
  createdAt: r.created_at as string,
});

const mapForm = (r: Row): CollectionForm => ({
  id: r.id as string,
  projectId: r.project_id as string,
  slug: r.slug as string,
  title: r.title as string,
  subtitle: r.subtitle as string,
  prompts: safeJsonArray(r.prompts_json),
  thankYouMessage: r.thank_you_message as string,
  allowVideo: Boolean(r.allow_video),
  accentColor: r.accent_color as string,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const mapTestimonial = (r: Row): Testimonial => ({
  id: r.id as string,
  projectId: r.project_id as string,
  formId: (r.form_id as string | null) ?? null,
  status: r.status as ModerationStatus,
  featured: Boolean(r.featured),
  source: r.source as TestimonialSource,
  sourceUrl: r.source_url as string,
  rating: r.rating as number,
  quote: r.quote as string,
  authorName: r.author_name as string,
  authorRole: r.author_role as string,
  authorCompany: r.author_company as string,
  authorHandle: r.author_handle as string,
  authorAvatarUrl: r.author_avatar_url as string,
  mediaUrl: r.media_url as string,
  mediaType: r.media_type as MediaType,
  tags: safeJsonArray(r.tags_json),
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const newId = (prefix: string) => `${prefix}_${crypto.randomBytes(6).toString("hex")}`;

// ─── Projects ────────────────────────────────────────────────────────────────

export const listProjects = (): Project[] =>
  (getCache(getDb()).stmts.listProjects.all() as Row[]).map(mapProject);

export function getProjectBySlug(slug: string): Project | null {
  const cleanSlug = validateSlug(slug);
  const cache = getCache(getDb());
  syncExternalVersion(cache);
  if (cache.projectsBySlug.has(cleanSlug)) return cache.projectsBySlug.get(cleanSlug) ?? null;
  const row = cache.stmts.projectBySlug.get(cleanSlug) as Row | undefined;
  const project = row ? mapProject(row) : null;
  cache.projectsBySlug.set(cleanSlug, project);
  return project;
}

export function getDefaultProject(): Project {
  const cache = getCache(getDb());
  syncExternalVersion(cache);
  if (cache.defaultProject) return cache.defaultProject;
  const projects = listProjects();
  if (projects.length === 0) throw new Error("No projects found in database");
  return (cache.defaultProject = projects[0]);
}

// ─── Collection Forms ────────────────────────────────────────────────────────

export function listCollectionForms(projectId?: string): CollectionForm[] {
  const { stmts } = getCache(getDb());
  const rows = (projectId ? stmts.listFormsByProject.all(projectId) : stmts.listFormsAll.all()) as Row[];
  return rows.map(mapForm);
}

export function getCollectionFormBySlug(slug: string): CollectionForm | null {
  const cleanSlug = validateSlug(slug);
  const cache = getCache(getDb());
  syncExternalVersion(cache);
  if (cache.formsBySlug.has(cleanSlug)) return cache.formsBySlug.get(cleanSlug) ?? null;
  const row = cache.stmts.formBySlug.get(cleanSlug) as Row | undefined;
  const form = row ? mapForm(row) : null;
  cache.formsBySlug.set(cleanSlug, form);
  return form;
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

export type UpdateFormInput = Partial<Omit<CreateFormInput, "projectId" | "slug">>;

export function createCollectionForm(input: CreateFormInput): CollectionForm {
  const cache = getCache(getDb());
  const projectId = input.projectId || getDefaultProject().id;
  const slug = validateSlug(input.slug);
  const title = sanitizePlainText(input.title, 120);
  if (!title) throw new Error("Form title is required");
  if (cache.stmts.formIdBySlug.get(slug)) {
    throw new Error(`A collection form with slug "${slug}" already exists`);
  }

  const subtitle = sanitizePlainText(input.subtitle ?? "", 260);
  const prompts = sanitizePrompts(input.prompts ?? []);
  const thankYouMessage =
    sanitizePlainText(input.thankYouMessage ?? "", 320) ||
    "Thank you. Your testimonial has been submitted for review.";
  const allowVideo = input.allowVideo !== false;
  const accentColor = sanitizeHexColor(input.accentColor, "#1D4ED8");
  const now = new Date().toISOString();
  const id = newId("form");

  cache.stmts.insertForm.run(
    id, projectId, slug, title, subtitle, JSON.stringify(prompts),
    thankYouMessage, allowVideo ? 1 : 0, accentColor, now, now
  );
  invalidateCache(cache, true);
  return { id, projectId, slug, title, subtitle, prompts, thankYouMessage, allowVideo, accentColor, createdAt: now, updatedAt: now };
}

export function updateCollectionForm(slug: string, patch: UpdateFormInput): CollectionForm | null {
  const cleanSlug = validateSlug(slug);
  const existing = getCollectionFormBySlug(cleanSlug);
  if (!existing) return null;

  const title = patch.title !== undefined ? sanitizePlainText(patch.title, 120) : existing.title;
  if (!title) throw new Error("Form title cannot be empty");
  const subtitle = patch.subtitle !== undefined ? sanitizePlainText(patch.subtitle, 260) : existing.subtitle;
  const prompts = patch.prompts !== undefined ? sanitizePrompts(patch.prompts) : existing.prompts;
  const thankYouMessage =
    patch.thankYouMessage !== undefined
      ? sanitizePlainText(patch.thankYouMessage, 320) || existing.thankYouMessage
      : existing.thankYouMessage;
  const allowVideo = patch.allowVideo !== undefined ? Boolean(patch.allowVideo) : existing.allowVideo;
  const accentColor =
    patch.accentColor !== undefined ? sanitizeHexColor(patch.accentColor, existing.accentColor) : existing.accentColor;
  const updatedAt = new Date().toISOString();

  const cache = getCache(getDb());
  cache.stmts.updateForm.run(
    title, subtitle, JSON.stringify(prompts), thankYouMessage,
    allowVideo ? 1 : 0, accentColor, updatedAt, cleanSlug
  );
  invalidateCache(cache, true);
  return { ...existing, title, subtitle, prompts, thankYouMessage, allowVideo, accentColor, updatedAt };
}

export function deleteCollectionForm(slug: string): boolean {
  const cache = getCache(getDb());
  const changes = cache.stmts.deleteForm.run(validateSlug(slug)).changes;
  if (changes > 0) invalidateCache(cache, true);
  return changes > 0;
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

export type UpdateTestimonialInput = Partial<Omit<CreateTestimonialInput, "projectId" | "formId" | "source">>;

function resolveMediaType(mediaUrl: string, requested: MediaType | undefined, fallback: MediaType): MediaType {
  if (!mediaUrl) return "none";
  if (requested !== undefined && requested !== "none") return validateMediaType(requested);
  if (fallback !== "none") return fallback;
  return /\.(mp3|wav|ogg|m4a|webm)$/i.test(mediaUrl) && mediaUrl.includes("audio") ? "audio" : "video";
}

export function createTestimonial(input: CreateTestimonialInput): Testimonial {
  const cache = getCache(getDb());
  const projectId = input.projectId || getDefaultProject().id;
  const status = input.status ? validateModerationStatus(input.status) : "pending";
  const featured = Boolean(input.featured) && status === "approved";
  const source = validateTestimonialSource(input.source);
  const rating = validateRating(input.rating);

  const quote = sanitizeQuote(input.quote);
  if (quote.length < 5) throw new Error("Testimonial quote must be at least 5 characters");
  const authorName = sanitizePlainText(input.authorName, 100);
  if (!authorName) throw new Error("Author name is required");

  const authorRole = sanitizePlainText(input.authorRole ?? "", 100);
  const authorCompany = sanitizePlainText(input.authorCompany ?? "", 100);
  const authorHandle = sanitizePlainText(input.authorHandle ?? "", 64);
  const sourceUrl = sanitizeUrl(input.sourceUrl ?? "", { fieldName: "sourceUrl" });
  const authorAvatarUrl = sanitizeUrl(input.authorAvatarUrl ?? "", { fieldName: "authorAvatarUrl" });
  const mediaUrl = sanitizeUrl(input.mediaUrl ?? "", { allowRelativeUpload: true, fieldName: "mediaUrl" });
  const mediaType = resolveMediaType(mediaUrl, input.mediaType, "none");
  const tags = sanitizeTags(input.tags ?? []);
  const now = new Date().toISOString();
  const id = newId("tst");
  const formId = input.formId ?? null;

  cache.stmts.insertTestimonial.run(
    id, projectId, formId, status, featured ? 1 : 0, source, sourceUrl, rating, quote,
    authorName, authorRole, authorCompany, authorHandle, authorAvatarUrl,
    mediaUrl, mediaType, JSON.stringify(tags), now, now
  );
  invalidateCache(cache);
  return {
    id, projectId, formId, status, featured, source, sourceUrl, rating, quote,
    authorName, authorRole, authorCompany, authorHandle, authorAvatarUrl,
    mediaUrl, mediaType, tags, createdAt: now, updatedAt: now,
  };
}

/** Public submission entry point: ALWAYS forces status = 'pending' and featured = false. */
export function submitPublicTestimonial(
  formSlug: string,
  payload: Omit<CreateTestimonialInput, "projectId" | "formId" | "status" | "featured" | "source">
): Testimonial {
  const form = getCollectionFormBySlug(formSlug);
  if (!form) throw new Error("Collection form not found");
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
  const row = getCache(getDb()).stmts.testimonialById.get(id) as Row | undefined;
  return row ? mapTestimonial(row) : null;
}

export function listTestimonials(filters: {
  projectId?: string;
  status?: ModerationStatus | "all";
  featured?: boolean;
  search?: string;
} = {}): Testimonial[] {
  const db = getDb();
  const { stmts } = getCache(db);
  const hasSearch = Boolean(filters.search?.trim());

  if (!filters.featured) {
    if (!hasSearch && !filters.projectId && (!filters.status || filters.status === "all")) {
      return (stmts.listAll.all() as Row[]).map(mapTestimonial);
    }
    if (filters.projectId && filters.status && filters.status !== "all") {
      const validStatus = validateModerationStatus(filters.status);
      if (!hasSearch) {
        return (stmts.listByProjectStatus.all(filters.projectId, validStatus) as Row[]).map(mapTestimonial);
      }
      const q = `%${filters.search!.trim()}%`;
      return (stmts.listByProjectStatusSearch.all(filters.projectId, validStatus, q, q, q, q) as Row[]).map(mapTestimonial);
    }
  }

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.projectId) { clauses.push("project_id = ?"); params.push(filters.projectId); }
  if (filters.status && filters.status !== "all") { clauses.push("status = ?"); params.push(validateModerationStatus(filters.status)); }
  if (filters.featured) clauses.push("featured = 1");
  if (hasSearch) {
    const q = `%${filters.search!.trim().toLowerCase()}%`;
    clauses.push("(LOWER(quote) LIKE ? OR LOWER(author_name) LIKE ? OR LOWER(author_company) LIKE ? OR LOWER(tags_json) LIKE ?)");
    params.push(q, q, q, q);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  return (db.prepare(`SELECT * FROM testimonials ${where} ORDER BY featured DESC, created_at DESC`).all(...params) as Row[]).map(mapTestimonial);
}

/** Public widget feed: STRICTLY status = 'approved', write-epoch + PRAGMA data_version cached. */
export function listApprovedTestimonialsForWidget(
  projectSlug: string,
  options: { featuredOnly?: boolean; tag?: string; limit?: number } = {}
): { project: Project; testimonials: Testimonial[] } | null {
  const cleanSlug = validateSlug(projectSlug);
  const cache = getCache(getDb());
  syncExternalVersion(cache);

  const featuredOnly = Boolean(options.featuredOnly);
  const targetTag = options.tag?.trim() ? sanitizePlainText(options.tag, 32).toLowerCase() : "";
  const safeLimit =
    options.limit !== undefined && Number.isFinite(options.limit) && options.limit > 0
      ? Math.min(500, Math.floor(options.limit))
      : 0;
  const cacheKey = `${cleanSlug}|${featuredOnly ? 1 : 0}|${targetTag}|${safeLimit}`;

  if (cache.widgetFeeds.has(cacheKey)) {
    const hit = cache.widgetFeeds.get(cacheKey);
    return hit ? { project: hit.project, testimonials: hit.testimonials.slice() } : null;
  }

  const project = getProjectBySlug(cleanSlug);
  if (!project) {
    cache.widgetFeeds.set(cacheKey, null);
    return null;
  }

  const rows = (featuredOnly ? cache.stmts.widgetFeatured.all(project.id) : cache.stmts.widgetAll.all(project.id)) as Row[];
  let items = rows.map(mapTestimonial).filter((t) => t.status === "approved");
  if (targetTag) items = items.filter((t) => t.tags.includes(targetTag));
  if (safeLimit > 0 && items.length > safeLimit) items = items.slice(0, safeLimit);

  if (cache.widgetFeeds.size > 64) cache.widgetFeeds.clear();
  cache.widgetFeeds.set(cacheKey, { project, testimonials: items });
  return { project, testimonials: items.slice() };
}

export function updateTestimonial(id: string, patch: UpdateTestimonialInput): Testimonial | null {
  const existing = getTestimonialById(id);
  if (!existing) return null;

  const status = patch.status !== undefined ? validateModerationStatus(patch.status) : existing.status;
  const featured = status === "approved" && (patch.featured !== undefined ? Boolean(patch.featured) : existing.featured);
  const rating = patch.rating !== undefined ? validateRating(patch.rating) : existing.rating;
  const quote = patch.quote !== undefined ? sanitizeQuote(patch.quote) : existing.quote;
  if (quote.length < 5) throw new Error("Testimonial quote must be at least 5 characters");
  const authorName = patch.authorName !== undefined ? sanitizePlainText(patch.authorName, 100) : existing.authorName;
  if (!authorName) throw new Error("Author name cannot be empty");

  const authorRole = patch.authorRole !== undefined ? sanitizePlainText(patch.authorRole, 100) : existing.authorRole;
  const authorCompany = patch.authorCompany !== undefined ? sanitizePlainText(patch.authorCompany, 100) : existing.authorCompany;
  const authorHandle = patch.authorHandle !== undefined ? sanitizePlainText(patch.authorHandle, 64) : existing.authorHandle;
  const authorAvatarUrl = patch.authorAvatarUrl !== undefined ? sanitizeUrl(patch.authorAvatarUrl, { fieldName: "authorAvatarUrl" }) : existing.authorAvatarUrl;
  const sourceUrl = patch.sourceUrl !== undefined ? sanitizeUrl(patch.sourceUrl, { fieldName: "sourceUrl" }) : existing.sourceUrl;
  const mediaUrl = patch.mediaUrl !== undefined ? sanitizeUrl(patch.mediaUrl, { allowRelativeUpload: true, fieldName: "mediaUrl" }) : existing.mediaUrl;
  const mediaType = resolveMediaType(mediaUrl, patch.mediaType, existing.mediaType);
  const tags = patch.tags !== undefined ? sanitizeTags(patch.tags) : existing.tags;
  const updatedAt = new Date().toISOString();

  const cache = getCache(getDb());
  cache.stmts.updateTestimonial.run(
    status, featured ? 1 : 0, rating, quote, authorName, authorRole, authorCompany,
    authorHandle, authorAvatarUrl, sourceUrl, mediaUrl, mediaType,
    JSON.stringify(tags), updatedAt, id
  );
  invalidateCache(cache);
  return {
    ...existing, status, featured, rating, quote, authorName, authorRole, authorCompany,
    authorHandle, authorAvatarUrl, sourceUrl, mediaUrl, mediaType, tags, updatedAt,
  };
}

export function deleteTestimonial(id: string): boolean {
  const cache = getCache(getDb());
  const changes = cache.stmts.deleteTestimonial.run(id).changes;
  if (changes > 0) invalidateCache(cache);
  return changes > 0;
}

export function getDashboardStats(projectId?: string): DashboardStats {
  const cache = getCache(getDb());
  syncExternalVersion(cache);
  const key = projectId ?? "__all__";
  const cached = cache.statsByKey.get(key);
  if (cached) return { ...cached };

  const row = (projectId ? cache.stmts.statsByProject.get(projectId) : cache.stmts.statsAll.get()) as Row;
  const approved = Number(row.approved ?? 0);
  const avgRaw = row.avg_rating as number | null;
  const stats: DashboardStats = {
    total: Number(row.total ?? 0),
    approved,
    pending: Number(row.pending ?? 0),
    archived: Number(row.archived ?? 0),
    featured: Number(row.featured ?? 0),
    avgRating: approved > 0 && avgRaw !== null ? Number(avgRaw.toFixed(2)) : 0,
  };
  cache.statsByKey.set(key, stats);
  return { ...stats };
}
