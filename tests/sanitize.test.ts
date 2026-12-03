import { describe, expect, it } from "vitest";
import {
  clampRadius,
  sanitizeHexColor,
  sanitizePlainText,
  sanitizeQuote,
  sanitizeTags,
  sanitizeUrl,
  validateRating,
  validateSlug,
} from "@/lib/sanitize";

describe("XSS & HTML Sanitization", () => {
  it("strips script, iframe, svg, and event-handler tags completely", () => {
    const payloads = [
      '<script>alert("xss")</script>Great product!',
      '<img src=x onerror="alert(1)">Loved r8',
      '<svg onload=alert(1)><script>evil()</script></svg>Fast embeds',
      '<iframe src="javascript:alert(1)"></iframe>Clean UI',
      'Hello <a href="javascript:alert(1)">world</a>',
    ];

    for (const payload of payloads) {
      const cleaned = sanitizeQuote(payload);
      expect(cleaned).not.toContain("<");
      expect(cleaned).not.toContain(">");
      expect(cleaned.toLowerCase()).not.toContain("alert(");
      expect(cleaned.toLowerCase()).not.toContain("<script");
      expect(cleaned.length).toBeGreaterThan(0);
    }
  });

  it("removes control characters and enforces max length", () => {
    const dirty = "Alice\u0000\u0007Smith" + "x".repeat(300);
    const cleaned = sanitizePlainText(dirty, 50);
    expect(cleaned.length).toBeLessThanOrEqual(50);
    expect(cleaned).not.toContain("\u0000");
    expect(cleaned.startsWith("AliceSmith")).toBe(true);
  });
});

describe("URL Sanitization & Protocol Enforcement", () => {
  it("rejects javascript:, vbscript:, data:, file:, blob:, and obfuscated URLs", () => {
    const dangerous = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(document.cookie)",
      "   JaVaScRiPt:alert(1)",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
      "vbscript:msgbox(1)",
      "data:text/html,<script>alert(1)</script>",
      "data:image/svg+xml,<svg onload=alert(1)>",
      "file:///etc/passwd",
      "blob:https://example.com/123",
      "//evil.example.com/phish",
      "https://user:pass@example.com/leak",
      "not-a-valid-url",
    ];

    for (const bad of dangerous) {
      expect(() => sanitizeUrl(bad)).toThrow();
      expect(() => sanitizeUrl(bad, { allowRelativeUpload: true })).toThrow();
    }
  });

  it("accepts clean http/https URLs and empty values", () => {
    expect(sanitizeUrl("")).toBe("");
    expect(sanitizeUrl("   ")).toBe("");
    expect(sanitizeUrl("https://x.com/founder/status/123")).toBe(
      "https://x.com/founder/status/123"
    );
    expect(sanitizeUrl("http://localhost:3102/embed/demo")).toBe(
      "http://localhost:3102/embed/demo"
    );
  });

  it("allows internal /api/uploads/ paths only when explicitly enabled and blocks traversal", () => {
    expect(() => sanitizeUrl("/api/uploads/clip-123.mp4")).toThrow();
    expect(
      sanitizeUrl("/api/uploads/clip-123.mp4", { allowRelativeUpload: true })
    ).toBe("/api/uploads/clip-123.mp4");

    expect(() =>
      sanitizeUrl("/api/uploads/../../etc/passwd", { allowRelativeUpload: true })
    ).toThrow();
    expect(() =>
      sanitizeUrl("/api/uploads/bad?x=1", { allowRelativeUpload: true })
    ).toThrow();
  });
});

describe("Slug Validation", () => {
  it("accepts valid lowercase slugs and normalizes case", () => {
    expect(validateSlug("demo")).toBe("demo");
    expect(validateSlug("Beta-Launch-2026")).toBe("beta-launch-2026");
    expect(validateSlug("a1")).toBe("a1");
  });

  it("rejects malformed, traversal, or out-of-bounds slugs", () => {
    const badSlugs = [
      "",
      "a",
      "-leading",
      "trailing-",
      "double--hyphen",
      "has space",
      "../etc",
      "slug/path",
      "slug?query=1",
      "<script>",
      "x".repeat(65),
    ];

    for (const bad of badSlugs) {
      expect(() => validateSlug(bad)).toThrow();
    }
  });
});

describe("Rating Bounds & Visual Helpers", () => {
  it("accepts integer ratings strictly within 1..5", () => {
    expect(validateRating(1)).toBe(1);
    expect(validateRating(3)).toBe(3);
    expect(validateRating(5)).toBe(5);
    expect(validateRating("4")).toBe(4);
  });

  it("rejects out-of-bounds, decimal, or non-numeric ratings", () => {
    for (const bad of [0, -1, 6, 10, 4.5, 1.1, NaN, Infinity, "five", "", null, undefined]) {
      expect(() => validateRating(bad)).toThrow();
    }
  });

  it("sanitizes hex colors, tags, and corner radius safely", () => {
    expect(sanitizeHexColor("#E5482E")).toBe("#E5482E");
    expect(sanitizeHexColor("red; background:url(javascript:alert(1))")).toBe("#E5482E");
    expect(clampRadius(999)).toBe(32);
    expect(clampRadius(-10)).toBe(0);
    expect(sanitizeTags(["<b>Fast</b>", "fast", "Self-Hosted", ""])).toEqual([
      "fast",
      "self-hosted",
    ]);
  });
});
