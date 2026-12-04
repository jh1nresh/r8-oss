import fs from "fs";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDbForTests, getDb } from "@/lib/db";
import {
  createTestimonial,
  deleteTestimonial,
  getDashboardStats,
  getDefaultProject,
  listApprovedTestimonialsForWidget,
  updateTestimonial,
} from "@/lib/repository";
import { sanitizePlainText, sanitizeQuote, sanitizeUrl, validateRating, validateSlug } from "@/lib/sanitize";
import { MAX_UPLOAD_BYTES, hasValidMagicBytes, resolveSafeUploadPath, saveMediaUpload } from "@/lib/storage";
import { POST as testimonialsPost } from "@/app/api/testimonials/route";
import { POST as submitFormPost } from "@/app/api/forms/[slug]/submit/route";
import { GET as widgetGet } from "@/app/api/widget/[projectSlug]/route";
import { GET as uploadGet } from "@/app/api/uploads/[filename]/route";
import type { ModerationStatus } from "@/lib/types";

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
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "r8-inv-"));
  process.env.R8_DB_PATH = path.join(tmpDir, "inv.db");
  process.env.R8_UPLOAD_DIR = path.join(tmpDir, "uploads");
  closeDbForTests();
});

afterEach(() => {
  closeDbForTests();
  delete process.env.R8_DB_PATH;
  delete process.env.R8_UPLOAD_DIR;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Formal Invariants & git-log Bug-Class Property Tests", () => {
  it("Invariant 1 (Visibility Isolation + ETag): /api/widget/[slug] NEVER leaks pending/archived across 150 fuzzed queries & mutations", async () => {
    const rand = mulberry32(101);
    const statuses: ModerationStatus[] = ["pending", "approved", "archived"];
    const tagPool = ["speed", "migration", "dark-mode", "' OR '1'='1", "<script>", ""];
    const ids: string[] = [];

    for (let i = 0; i < 30; i++) {
      const st = statuses[Math.floor(rand() * statuses.length)];
      const created = createTestimonial({
        status: st,
        featured: rand() > 0.5,
        rating: 1 + Math.floor(rand() * 5),
        quote: `Isolation trial quote #${i} validating strict approved-only filtering.`,
        authorName: `Author ${i}`,
        tags: [tagPool[i % 3]],
      });
      ids.push(created.id);
    }

    for (let trial = 0; trial < 150; trial++) {
      if (trial % 5 === 0) {
        const id = ids[Math.floor(rand() * ids.length)];
        updateTestimonial(id, {
          status: statuses[Math.floor(rand() * statuses.length)],
          featured: rand() > 0.5,
        });
      }

      const qs = new URLSearchParams();
      if (rand() > 0.5) qs.set("featured", "true");
      if (rand() > 0.4) qs.set("tag", tagPool[Math.floor(rand() * tagPool.length)]);
      if (rand() > 0.5) qs.set("limit", String(1 + Math.floor(rand() * 20)));
      // Attacker attempts status override in query string — must be ignored
      qs.set("status", trial % 2 === 0 ? "pending" : "archived");

      const url = `http://localhost:3102/api/widget/demo?${qs.toString()}`;
      const res = await widgetGet(new NextRequest(url), {
        params: Promise.resolve({ projectSlug: "demo" }),
      });
      expect(res.status).toBe(200);
      const etag = res.headers.get("etag");
      expect(etag).toBeTruthy();
      expect(res.headers.get("cache-control")).toContain("public");

      const body = await res.json();
      for (const item of body.testimonials) {
        expect(item.status).toBe("approved");
      }

      // Conditional GET with matching ETag returns 304 Not Modified
      const cached = await widgetGet(
        new NextRequest(url, { headers: { "if-none-match": etag! } }),
        { params: Promise.resolve({ projectSlug: "demo" }) }
      );
      expect(cached.status).toBe(304);
    }
  });

  it("Invariant 2 (Submission Boundary — Counterexample #1 regression): POST /api/testimonials & /api/forms/[slug]/submit ALWAYS force pending + unfeatured across 120 trials", async () => {
    const rand = mulberry32(202);
    const maliciousStatuses = ["approved", "archived", "pending", "published", "ADMIN", 1, null, true];
    const maliciousFeatured = [true, 1, "true", "yes", {}, []];

    for (let i = 0; i < 120; i++) {
      const payload = {
        rating: 1 + Math.floor(rand() * 5),
        quote: `Public boundary trial #${i} attempting moderation bypass via body fields.`,
        authorName: `Submitter ${i}`,
        status: maliciousStatuses[i % maliciousStatuses.length],
        featured: maliciousFeatured[i % maliciousFeatured.length],
      };

      const res =
        i % 2 === 0
          ? await testimonialsPost(
              new NextRequest("http://localhost:3102/api/testimonials", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              })
            )
          : await submitFormPost(
              new NextRequest("http://localhost:3102/api/forms/demo/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              }),
              { params: Promise.resolve({ slug: "demo" }) }
            );

      expect(res.status).toBe(201);
      const { testimonial } = await res.json();
      expect(testimonial.status).toBe("pending");
      expect(testimonial.featured).toBe(false);
    }

    const feed = listApprovedTestimonialsForWidget("demo")!;
    expect(feed.testimonials.every((t) => !t.quote.startsWith("Public boundary trial"))).toBe(true);
  });

  it("Invariant 3a (Sanitization Totality — HTML/XSS): 500 fuzzed nested/unclosed/bidi/control payloads NEVER retain tags, angle brackets, or script bodies", () => {
    const rand = mulberry32(303);
    const payloads = [
      "<script>alert(1)</script>",
      "<script>alert(1)",
      "<scr<script>ipt>alert(1)</scr</script>ipt>",
      "<STYLE>body{background:url(javascript:alert(1))}</STYLE>",
      "<svg/onload=alert(1)>",
      "<iframe src='javascript:alert(1)'>",
      "<object data='data:text/html,<script>alert(1)</script>'>",
      "<img src=x onerror=alert(1)>",
      "\u0000\u0007\u001b\u202e\u2066",
      "Legitimate customer review text ",
      "Super fast & clean embed! ",
    ];

    for (let i = 0; i < 500; i++) {
      let input = "";
      const parts = 2 + Math.floor(rand() * 5);
      for (let p = 0; p < parts; p++) input += payloads[Math.floor(rand() * payloads.length)];

      const plain = sanitizePlainText(input, 500);
      const quote = sanitizeQuote(input);

      for (const out of [plain, quote]) {
        expect(out).not.toMatch(/[<>]/);
        expect(out).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/);
        expect(out.toLowerCase()).not.toContain("alert(");
        expect(out.toLowerCase()).not.toContain("onerror=");
        expect(out.toLowerCase()).not.toContain("onload=");
      }
    }
  });

  it("Invariant 3b (Sanitization Totality — URLs): 500 fuzzed entity/unicode/whitespace-obfuscated schemes & bad upload paths ALWAYS throw", () => {
    const rand = mulberry32(404);
    const schemes = ["javascript", "vbscript", "data", "file", "blob"];
    const noise = ["", " ", "\t", "\n", "\r", "\u00A0", "\u200B", "\uFEFF"];

    for (let i = 0; i < 400; i++) {
      const scheme = schemes[Math.floor(rand() * schemes.length)];
      let mutated = "";
      for (const ch of scheme) {
        const c = rand() > 0.5 ? ch.toUpperCase() : ch.toLowerCase();
        if (rand() > 0.85) {
          mutated += `&#${c.charCodeAt(0)};`;
        } else if (rand() > 0.85) {
          mutated += `&#x${c.charCodeAt(0).toString(16)};`;
        } else {
          mutated += c;
        }
        if (rand() > 0.65) mutated += noise[Math.floor(rand() * noise.length)];
      }
      const colon = rand() > 0.8 ? "&colon;" : ":";
      const prefix = noise[Math.floor(rand() * noise.length)];
      const badUrl = `${prefix}${mutated}${colon}alert(${i})`;

      expect(() => sanitizeUrl(badUrl)).toThrow();
      expect(() => sanitizeUrl(badUrl, { allowRelativeUpload: true })).toThrow();
    }

    const badUploads = [
      "/api/uploads/../etc/passwd",
      "/api/uploads/evil.html",
      "/api/uploads/evil.svg",
      "/api/uploads/evil.js",
      "/api/uploads/.env",
      "/api/uploads/clip.mp4\u0000.html",
      "/api/uploads/sub/clip.mp4",
      "//evil.example.com/x.mp4",
    ];
    for (const bad of badUploads) {
      expect(() => sanitizeUrl(bad, { allowRelativeUpload: true })).toThrow();
    }
  });

  it("Invariant 4 (Upload Safety — Magic Bytes, Size Cap & Path Traversal): 200+ adversarial cases rejected, valid media accepted", async () => {
    const rand = mulberry32(505);

    // 1. Path traversal / non-media filename rejection (120 trials)
    const badNames = [
      "../r8.db", "..\\r8.db", "a/b.mp4", "a\\b.mp4", "clip.mp4\u0000.txt",
      ".env", "index.html", "xss.svg", "payload.js", "..", ".", "clip..mp4", "",
    ];
    for (let i = 0; i < 120; i++) {
      const name = i < badNames.length ? badNames[i] : `../${Math.floor(rand() * 9999)}/evil.html`;
      expect(resolveSafeUploadPath(name)).toBeNull();
      const res = await uploadGet(new NextRequest(`http://localhost:3102/api/uploads/${encodeURIComponent(name)}`), {
        params: Promise.resolve({ filename: name }),
      });
      expect(res.status).toBe(400);
    }

    // 2. Spoofed MIME / polyglot magic-byte rejection (100 trials)
    const allowedMimes = ["video/mp4", "video/webm", "video/quicktime", "audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/webm"];
    const spoofPayloads = [
      Buffer.from("<html><script>alert(1)</script></html>"),
      Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>"),
      Buffer.from("\x7fELF\x02\x01\x01\x00"),
      Buffer.from("MZ\x90\x00\x03\x00\x00\x00"),
      Buffer.from("plain text pretending to be video"),
      Buffer.from([0x00, 0x01, 0x02]), // too short
    ];
    for (let i = 0; i < 100; i++) {
      const mime = allowedMimes[i % allowedMimes.length];
      const buf = spoofPayloads[i % spoofPayloads.length];
      expect(hasValidMagicBytes(buf, mime)).toBe(false);
      await expect(saveMediaUpload({ buffer: buf, mimeType: mime })).rejects.toThrow();
    }

    // 3. Size cap & empty file enforcement
    await expect(saveMediaUpload({ buffer: Buffer.alloc(0), mimeType: "video/mp4" })).rejects.toThrow();
    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 1);
    oversized.write("ftyp", 4, "ascii");
    await expect(saveMediaUpload({ buffer: oversized, mimeType: "video/mp4" })).rejects.toThrow();

    // 4. Valid magic bytes for all supported formats succeed & serve safely
    const validSamples: [string, Buffer][] = [
      ["video/mp4", Buffer.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])],
      ["video/webm", Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81])],
      ["video/quicktime", Buffer.from([0, 0, 0, 0x14, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20])],
      ["audio/mpeg", Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00])],
      ["audio/mp4", Buffer.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20])],
      ["audio/ogg", Buffer.from("OggS\x00\x02\x00\x00\x00\x00\x00\x00")],
      ["audio/wav", Buffer.from("RIFF\x24\x00\x00\x00WAVEfmt ")],
      ["audio/webm", Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00])],
    ];
    for (const [mime, buf] of validSamples) {
      const saved = await saveMediaUpload({ buffer: buf, mimeType: mime });
      expect(saved.url).toMatch(/^\/api\/uploads\/\d+-[a-f0-9]+\.(mp4|webm|mov|mp3|m4a|ogg|wav)$/);
      const serveRes = await uploadGet(
        new NextRequest(`http://localhost:3102${saved.url}`),
        { params: Promise.resolve({ filename: saved.filename }) }
      );
      expect(serveRes.status).toBe(200);
      expect(serveRes.headers.get("x-content-type-options")).toBe("nosniff");
    }
  });

  it("Invariant 5 (Rating, Stats & SQLite CHECK Constraints — Counterexample #2 regression): strict bounds across 150 state transitions & empty DB", async () => {
    const db = getDb();
    const project = getDefaultProject();

    // Direct SQLite CHECK constraints block float ratings, out-of-range ratings, and non-approved featured rows
    const rawInsert = db.prepare(`
      INSERT INTO testimonials (
        id, project_id, status, featured, source, rating, quote, author_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'manual', ?, ?, ?, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
    `);
    expect(() => rawInsert.run("bad_float", project.id, "approved", 0, 3.5, "Float rating test", "A")).toThrow();
    expect(() => rawInsert.run("bad_zero", project.id, "approved", 0, 0, "Zero rating test", "A")).toThrow();
    expect(() => rawInsert.run("bad_six", project.id, "approved", 0, 6, "Six rating test", "A")).toThrow();
    expect(() => rawInsert.run("bad_feat", project.id, "pending", 1, 5, "Pending featured test", "A")).toThrow();
    expect(() => rawInsert.run("bad_short", project.id, "pending", 0, 5, "hi", "A")).toThrow();

    // Empty database MUST report avgRating === 0 (never 5.0!)
    db.prepare("DELETE FROM testimonials").run();
    const emptyStats = getDashboardStats(project.id);
    expect(emptyStats).toEqual({ total: 0, approved: 0, pending: 0, archived: 0, featured: 0, avgRating: 0 });

    const emptyWidgetRes = await widgetGet(new NextRequest("http://localhost:3102/api/widget/demo"), {
      params: Promise.resolve({ projectSlug: "demo" }),
    });
    const emptyWidget = await emptyWidgetRes.json();
    expect(emptyWidget.meta.count).toBe(0);
    expect(emptyWidget.meta.avgRating).toBe(0);

    // 150 randomized mutations verifying stats algebra on EVERY step
    const rand = mulberry32(606);
    const statuses: ModerationStatus[] = ["pending", "approved", "archived"];
    const liveIds: string[] = [];

    for (let step = 0; step < 150; step++) {
      const op = rand();
      if (liveIds.length === 0 || op < 0.45) {
        const created = createTestimonial({
          projectId: project.id,
          status: statuses[Math.floor(rand() * statuses.length)],
          featured: rand() > 0.5,
          rating: 1 + Math.floor(rand() * 5),
          quote: `Stats consistency trial #${step} proving exact invariant holds.`,
          authorName: `User ${step}`,
        });
        liveIds.push(created.id);
      } else if (op < 0.85) {
        const id = liveIds[Math.floor(rand() * liveIds.length)];
        updateTestimonial(id, {
          status: statuses[Math.floor(rand() * statuses.length)],
          featured: rand() > 0.5,
          rating: 1 + Math.floor(rand() * 5),
        });
      } else {
        const idx = Math.floor(rand() * liveIds.length);
        const [removed] = liveIds.splice(idx, 1);
        deleteTestimonial(removed);
      }

      const s = getDashboardStats(project.id);
      expect(s.total).toBe(s.approved + s.pending + s.archived);
      expect(s.featured).toBeLessThanOrEqual(s.approved);
      if (s.approved === 0) {
        expect(s.avgRating).toBe(0);
      } else {
        expect(s.avgRating).toBeGreaterThanOrEqual(1);
        expect(s.avgRating).toBeLessThanOrEqual(5);
      }
    }

    // Parameterized rating & slug fuzz (200 trials)
    for (let i = 0; i < 200; i++) {
      const candidate = (rand() - 0.3) * 12;
      if (Number.isInteger(candidate) && candidate >= 1 && candidate <= 5) {
        expect(validateRating(candidate)).toBe(candidate);
      } else {
        expect(() => validateRating(candidate)).toThrow();
      }
      const badSlug = `bad${["..", "/", "\\", " ", "--", "'", "<", "\u0000"][i % 8]}slug${i}`;
      expect(() => validateSlug(badSlug)).toThrow();
    }
  });
});
