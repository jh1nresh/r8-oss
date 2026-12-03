import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDbForTests } from "@/lib/db";
import {
  createTestimonial,
  listApprovedTestimonialsForWidget,
  updateTestimonial,
} from "@/lib/repository";
import {
  sanitizePlainText,
  sanitizeQuote,
  sanitizeUrl,
  validateRating,
  validateSlug,
} from "@/lib/sanitize";
import type { ModerationStatus } from "@/lib/types";

// Deterministic PRNG (Mulberry32) so property tests are 100% reproducible
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "r8-prop-test-"));
  process.env.R8_DB_PATH = path.join(tmpDir, "prop.db");
  closeDbForTests();
});

afterEach(() => {
  closeDbForTests();
  delete process.env.R8_DB_PATH;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Property & Invariant Tests", () => {
  it("Property: sanitized text NEVER retains raw HTML angle brackets or script tags across 200 fuzzed inputs", () => {
    const rand = mulberry32(42);
    const fragments = [
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(2)>",
      "<svg/onload=prompt(1)>",
      "<iframe src='javascript:evil()'></iframe>",
      "<>",
      "<div onclick=x>",
      "Real customer praise for r8",
      "5 stars — super fast!",
      "\u0000\u0007\u001f",
    ];

    for (let i = 0; i < 200; i++) {
      let raw = "";
      const parts = 2 + Math.floor(rand() * 5);
      for (let p = 0; p < parts; p++) {
        raw += fragments[Math.floor(rand() * fragments.length)] + " ";
      }

      const plain = sanitizePlainText(raw, 500);
      const quote = sanitizeQuote(raw);

      expect(plain).not.toMatch(/[<>]/);
      expect(quote).not.toMatch(/[<>]/);
      expect(quote.toLowerCase()).not.toContain("alert(");
    }
  });

  it("Property: obfuscated dangerous protocols ALWAYS fail sanitizeUrl across 150 variants", () => {
    const rand = mulberry32(1337);
    const schemes = ["javascript", "vbscript", "data", "file", "blob"];
    const separators = ["", " ", "\t", "\n", "\r"];

    for (let i = 0; i < 150; i++) {
      const scheme = schemes[Math.floor(rand() * schemes.length)];
      let mutated = "";
      for (const ch of scheme) {
        mutated += rand() > 0.5 ? ch.toUpperCase() : ch.toLowerCase();
        if (rand() > 0.7) {
          mutated += separators[Math.floor(rand() * separators.length)];
        }
      }
      const prefix = separators[Math.floor(rand() * separators.length)];
      const url = `${prefix}${mutated}:alert(${i})`;

      expect(() => sanitizeUrl(url)).toThrow();
      expect(() => sanitizeUrl(url, { allowRelativeUpload: true })).toThrow();
    }
  });

  it("Property: validateRating accepts ONLY integers in [1..5] across 200 values", () => {
    const rand = mulberry32(2026);
    for (let i = 0; i < 200; i++) {
      const val = Math.floor(rand() * 30) - 10 + (rand() > 0.7 ? 0.5 : 0);
      const isValid = Number.isInteger(val) && val >= 1 && val <= 5;
      if (isValid) {
        expect(validateRating(val)).toBe(val);
      } else {
        expect(() => validateRating(val)).toThrow();
      }
    }
  });

  it("Property: randomized moderation state transitions NEVER leak a non-approved item into widget queries", () => {
    const rand = mulberry32(999);
    const statuses: ModerationStatus[] = ["pending", "approved", "archived"];
    const expectedStatus = new Map<string, ModerationStatus>();

    // Create 25 testimonials across random initial statuses
    for (let i = 0; i < 25; i++) {
      const initial = statuses[Math.floor(rand() * statuses.length)];
      const created = createTestimonial({
        status: initial,
        rating: 1 + Math.floor(rand() * 5),
        quote: `Randomized testimonial #${i} proving widget isolation invariants.`,
        authorName: `Customer ${i}`,
      });
      expectedStatus.set(created.id, initial);
    }

    const ids = Array.from(expectedStatus.keys());

    // Apply 60 random moderation transitions & assert invariant after EVERY step
    for (let step = 0; step < 60; step++) {
      const id = ids[Math.floor(rand() * ids.length)];
      const nextStatus = statuses[Math.floor(rand() * statuses.length)];
      const nextFeatured = rand() > 0.5;

      const updated = updateTestimonial(id, {
        status: nextStatus,
        featured: nextFeatured,
      })!;
      expectedStatus.set(id, nextStatus);

      // Non-approved items must never remain featured
      if (nextStatus !== "approved") {
        expect(updated.featured).toBe(false);
      }

      const widget = listApprovedTestimonialsForWidget("demo")!;
      const returnedIds = new Set(widget.testimonials.map((t) => t.id));

      for (const [trackedId, st] of expectedStatus.entries()) {
        if (st === "approved") {
          expect(returnedIds.has(trackedId)).toBe(true);
        } else {
          expect(returnedIds.has(trackedId)).toBe(false);
        }
      }
    }
  });

  it("Property: valid slugs always pass regex and invalid characters always throw", () => {
    const good = ["ab", "demo", "my-saas-2026", "r8-wall", "a0-b1-c2"];
    for (const s of good) {
      expect(validateSlug(s)).toBe(s);
    }
    const badChars = ["/", "\\", " ", ".", "?", "#", "&", "<", ">", '"', "'", "_"];
    for (const ch of badChars) {
      expect(() => validateSlug(`abc${ch}def`)).toThrow();
    }
  });
});
