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

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])?$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const DANGEROUS_PROTOCOL_PATTERNS = [
  /^\s*javascript:/i,
  /^\s*vbscript:/i,
  /^\s*data:/i,
  /^\s*file:/i,
  /^\s*blob:/i,
];

/**
 * Strips all HTML tags, script/style payloads, control chars, and dangerous inline event text.
 * Output is safe plain text ready for storage and React rendering.
 */
export function sanitizePlainText(input: unknown, maxLength = MAX_SHORT_LEN): string {
  if (typeof input !== "string") return "";

  let cleaned = input
    // Remove null bytes & non-printable control characters except newline/tab
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    // Strip complete script/style/iframe/object/svg blocks including their contents
    .replace(/<\s*(script|style|iframe|object|embed|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    // Strip any remaining HTML tags
    .replace(/<[^>]*>/g, "")
    // Collapse unclosed angle brackets to prevent tag smuggling
    .replace(/[<>]/g, "")
    .trim();

  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim();
  }

  return cleaned;
}

export function sanitizeQuote(input: unknown): string {
  if (typeof input !== "string") return "";
  const cleaned = sanitizePlainText(input, MAX_QUOTE_LEN)
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned;
}

/**
 * Validates and normalizes external or local-upload URLs.
 * STRICTLY rejects javascript:, vbscript:, data:, file:, blob:, and protocol-relative smuggling.
 * Returns "" for empty input, throws Error on disallowed/malformed URLs.
 */
export function sanitizeUrl(
  input: unknown,
  options: { allowRelativeUpload?: boolean; fieldName?: string } = {}
): string {
  const { allowRelativeUpload = false, fieldName = "URL" } = options;

  if (input === undefined || input === null) return "";
  if (typeof input !== "string") {
    throw new Error(`Invalid ${fieldName}: must be a string`);
  }

  const trimmed = input.trim();
  if (!trimmed) return "";

  if (trimmed.length > MAX_URL_LEN) {
    throw new Error(`Invalid ${fieldName}: exceeds maximum length`);
  }

  // Strip invisible characters/whitespace before protocol inspection to defeat "java\tscript:" tricks
  const collapsed = trimmed.replace(/[\u0000-\u0020\u007F]+/g, "");

  for (const pattern of DANGEROUS_PROTOCOL_PATTERNS) {
    if (pattern.test(trimmed) || pattern.test(collapsed)) {
      throw new Error(`Unsafe ${fieldName}: disallowed URL protocol`);
    }
  }

  // Allow safe internal uploaded media URLs only when explicitly permitted
  if (allowRelativeUpload && trimmed.startsWith("/api/uploads/")) {
    if (!/^\/api\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed) || trimmed.includes("..")) {
      throw new Error(`Unsafe ${fieldName}: invalid upload path`);
    }
    return trimmed;
  }

  // Disallow protocol-relative URLs like //evil.com
  if (trimmed.startsWith("//")) {
    throw new Error(`Unsafe ${fieldName}: protocol-relative URLs are not allowed`);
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

  // Reject embedded credentials in URLs
  if (parsed.username || parsed.password) {
    throw new Error(`Unsafe ${fieldName}: credentials in URLs are not allowed`);
  }

  return parsed.toString();
}

/**
 * Strictly validates slugs for projects and collection forms.
 * Only lowercase alphanumeric + internal single hyphens, 3-64 chars (or 2-64 chars).
 */
export function validateSlug(input: unknown): string {
  if (typeof input !== "string") {
    throw new Error("Slug must be a string");
  }
  const normalized = input.trim().toLowerCase();
  if (normalized.length < 2 || normalized.length > 64) {
    throw new Error("Slug must be between 2 and 64 characters");
  }
  if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])$/.test(normalized) || normalized.includes("--")) {
    throw new Error("Slug must contain only lowercase letters, numbers, and single hyphens");
  }
  void SLUG_REGEX;
  return normalized;
}

/**
 * Validates integer star ratings strictly within [1, 5].
 */
export function validateRating(input: unknown): number {
  const num = typeof input === "string" && input.trim() !== "" ? Number(input) : input;
  if (typeof num !== "number" || !Number.isFinite(num) || !Number.isInteger(num)) {
    throw new Error("Rating must be an integer between 1 and 5");
  }
  if (num < 1 || num > 5) {
    throw new Error("Rating must be between 1 and 5");
  }
  return num;
}

export function sanitizeHexColor(input: unknown, fallback = "#E5482E"): string {
  if (typeof input !== "string") return fallback;
  const trimmed = input.trim();
  return HEX_COLOR_REGEX.test(trimmed) ? trimmed : fallback;
}

export function sanitizeTags(input: unknown): string[] {
  let raw: string[] = [];
  if (Array.isArray(input)) {
    raw = input.filter((v): v is string => typeof v === "string");
  } else if (typeof input === "string") {
    raw = input.split(",");
  }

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
  if (input === "pending" || input === "approved" || input === "archived") {
    return input;
  }
  throw new Error("Invalid status: must be pending, approved, or archived");
}

export function validateTestimonialSource(input: unknown): TestimonialSource {
  if (
    input === "form" ||
    input === "x" ||
    input === "linkedin" ||
    input === "producthunt" ||
    input === "manual"
  ) {
    return input;
  }
  return "manual";
}

export function validateMediaType(input: unknown): MediaType {
  if (input === "video" || input === "audio" || input === "none") {
    return input;
  }
  return "none";
}

export function sanitizeWidgetLayout(input: unknown): WidgetLayout {
  if (
    input === "masonry" ||
    input === "marquee" ||
    input === "carousel" ||
    input === "badge"
  ) {
    return input;
  }
  return "masonry";
}

export function sanitizeWidgetTheme(input: unknown): WidgetTheme {
  return input === "dark" ? "dark" : "light";
}

export function clampRadius(input: unknown, fallback = 16): number {
  const num = Number(input);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(32, Math.round(num)));
}
