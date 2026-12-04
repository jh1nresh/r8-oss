import type {
  MediaType,
  ModerationStatus,
  TestimonialSource,
  WidgetLayout,
  WidgetTheme,
} from "./types";

const MAX_QUOTE_LEN = 2000;
const MAX_SHORT_LEN = 140;
const MAX_URL_LEN = 2048;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])$/;
const DIRTY_TEXT_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069<>]/;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const DANGEROUS_BLOCK_RE = /<\s*(script|style|iframe|object|embed|svg)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const UNCLOSED_DANGEROUS_RE = /<\s*(script|style|iframe|object|embed|svg)\b[\s\S]*$/gi;
const TAG_RE = /<[^>]*>/g;
const ANGLE_RE = /[<>]/g;
const DANGEROUS_SCHEME_RE = /^(?:javascript|vbscript|data|file|blob):/i;
const URL_INVISIBLE_RE = /[\u0000-\u0020\u007F-\u00A0\u1680\u2000-\u200F\u2028-\u202F\u205F\u3000\uFEFF]+/g;
const UPLOAD_PATH_RE = /^\/api\/uploads\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:mp4|mov|webm|mp3|m4a|ogg|wav)$/i;
const ENTITY_RE = /&#x([0-9a-f]+);?|&#([0-9]+);?|&colon;/gi;

function decodeSchemeEntities(raw: string): string {
  if (!raw.includes("&")) return raw;
  return raw.replace(ENTITY_RE, (m, hex, dec) => {
    if (m.toLowerCase() === "&colon;") return ":";
    const code = hex ? parseInt(hex, 16) : parseInt(dec, 10);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff
      ? String.fromCodePoint(code)
      : "";
  });
}

/**
 * Strips all HTML tags, script/style payloads (including nested/unclosed),
 * control/bidi chars, and stray angle brackets. Fast-paths clean text.
 */
export function sanitizePlainText(input: unknown, maxLength = MAX_SHORT_LEN): string {
  if (typeof input !== "string") return "";

  if (!DIRTY_TEXT_RE.test(input)) {
    const trimmed = input.trim();
    return trimmed.length > maxLength ? trimmed.slice(0, maxLength).trim() : trimmed;
  }

  let cleaned = input.replace(CONTROL_CHARS_RE, "");
  while (cleaned.includes("<")) {
    const next = cleaned
      .replace(DANGEROUS_BLOCK_RE, "")
      .replace(UNCLOSED_DANGEROUS_RE, "")
      .replace(TAG_RE, "");
    if (next === cleaned) break;
    cleaned = next;
  }
  if (cleaned.includes("<") || cleaned.includes(">")) {
    cleaned = cleaned.replace(ANGLE_RE, "");
  }
  cleaned = cleaned.trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength).trim() : cleaned;
}

export function sanitizeQuote(input: unknown): string {
  if (typeof input !== "string") return "";
  const cleaned = sanitizePlainText(input, MAX_QUOTE_LEN);
  if (!cleaned.includes("\r") && !cleaned.includes("\n\n\n")) return cleaned;
  return cleaned.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Validates and normalizes external http(s) or local-upload media URLs.
 * Rejects javascript:, vbscript:, data:, file:, blob:, entity/whitespace-obfuscated
 * variants, credentials, and path traversal.
 */
export function sanitizeUrl(
  input: unknown,
  options: { allowRelativeUpload?: boolean; fieldName?: string } = {}
): string {
  const { allowRelativeUpload = false, fieldName = "URL" } = options;

  if (input === undefined || input === null) return "";
  if (typeof input !== "string") throw new Error(`Invalid ${fieldName}: must be a string`);

  const trimmed = input.trim();
  if (!trimmed) return "";
  if (trimmed.length > MAX_URL_LEN) {
    throw new Error(`Invalid ${fieldName}: exceeds maximum length`);
  }
  if (trimmed.includes("\u0000")) {
    throw new Error(`Unsafe ${fieldName}: null byte not allowed`);
  }

  // Fast path for clean relative uploads
  if (allowRelativeUpload && trimmed.startsWith("/api/uploads/")) {
    if (!UPLOAD_PATH_RE.test(trimmed) || trimmed.includes("..")) {
      throw new Error(`Unsafe ${fieldName}: invalid upload path`);
    }
    return trimmed;
  }

  // Fast path: only run entity/invisible-char scheme stripping when not already clean http(s)://
  const lowerPrefix = trimmed.slice(0, 8).toLowerCase();
  if (!lowerPrefix.startsWith("https://") && !lowerPrefix.startsWith("http://")) {
    const collapsed = decodeSchemeEntities(trimmed).replace(URL_INVISIBLE_RE, "");
    if (DANGEROUS_SCHEME_RE.test(collapsed)) {
      throw new Error(`Unsafe ${fieldName}: disallowed URL protocol`);
    }
    if (trimmed.startsWith("//") || collapsed.startsWith("//")) {
      throw new Error(`Unsafe ${fieldName}: protocol-relative URLs are not allowed`);
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid ${fieldName}: must be a valid http(s) URL`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Unsafe ${fieldName}: only http and https URLs are allowed`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`Unsafe ${fieldName}: credentials in URLs are not allowed`);
  }

  return parsed.toString();
}

export function validateSlug(input: unknown): string {
  if (typeof input !== "string") throw new Error("Slug must be a string");
  const normalized = input.trim().toLowerCase();
  if (normalized.length < 2 || normalized.length > 64) {
    throw new Error("Slug must be between 2 and 64 characters");
  }
  if (!SLUG_RE.test(normalized) || normalized.includes("--")) {
    throw new Error("Slug must contain only lowercase letters, numbers, and single hyphens");
  }
  return normalized;
}

export function validateRating(input: unknown): number {
  const num = typeof input === "string" && input.trim() !== "" ? Number(input) : input;
  if (typeof num !== "number" || !Number.isFinite(num) || !Number.isInteger(num)) {
    throw new Error("Rating must be an integer between 1 and 5");
  }
  if (num < 1 || num > 5) throw new Error("Rating must be between 1 and 5");
  return num;
}

export function sanitizeHexColor(input: unknown, fallback = "#E5482E"): string {
  if (typeof input !== "string") return fallback;
  const trimmed = input.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function sanitizeTags(input: unknown): string[] {
  const raw = Array.isArray(input)
    ? input.filter((v): v is string => typeof v === "string")
    : typeof input === "string"
      ? input.split(",")
      : [];

  const unique = new Set<string>();
  for (const tag of raw) {
    const clean = sanitizePlainText(tag, 32)
      .toLowerCase()
      .replace(/[^a-z0-9-_ ]/g, "")
      .trim();
    if (clean) unique.add(clean);
    if (unique.size >= 8) break;
  }
  return Array.from(unique);
}

export function sanitizePrompts(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const prompts: string[] = [];
  for (const item of input) {
    const clean = sanitizePlainText(item, 180);
    if (clean) prompts.push(clean);
    if (prompts.length >= 6) break;
  }
  return prompts;
}

export function validateModerationStatus(input: unknown): ModerationStatus {
  if (input === "pending" || input === "approved" || input === "archived") return input;
  throw new Error("Invalid status: must be pending, approved, or archived");
}

export function validateTestimonialSource(input: unknown): TestimonialSource {
  return input === "form" ||
    input === "x" ||
    input === "linkedin" ||
    input === "producthunt" ||
    input === "manual"
    ? input
    : "manual";
}

export function validateMediaType(input: unknown): MediaType {
  return input === "video" || input === "audio" || input === "none" ? input : "none";
}

export function sanitizeWidgetLayout(input: unknown): WidgetLayout {
  return input === "masonry" ||
    input === "marquee" ||
    input === "carousel" ||
    input === "badge"
    ? input
    : "masonry";
}

export function sanitizeWidgetTheme(input: unknown): WidgetTheme {
  return input === "dark" ? "dark" : "light";
}

export function clampRadius(input: unknown, fallback = 16): number {
  const num = Number(input);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(32, Math.round(num)));
}
