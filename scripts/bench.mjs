#!/usr/bin/env node
/**
 * r8 Hot-Path Benchmark (reproducible before/after harness).
 * Bundles current src/lib/{db,repository,sanitize}.ts via local esbuild into a
 * temp CJS module and benchmarks real SQLite + sanitizer hot paths against
 * 1,200 seeded testimonials.
 *
 * Usage: node scripts/bench.mjs
 */
import fs from "fs";
import os from "os";
import path from "path";
import { performance } from "perf_hooks";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
const esbuild = require(path.join(rootDir, "node_modules", "esbuild"));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "r8-bench-"));
const dbPath = path.join(tmpDir, "bench.db");

const entrySource = `
export * as db from "./src/lib/db.ts";
export * as repo from "./src/lib/repository.ts";
export * as sanitize from "./src/lib/sanitize.ts";
`;

const built = esbuild.buildSync({
  stdin: {
    contents: entrySource,
    resolveDir: rootDir,
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
  external: ["better-sqlite3"],
  logLevel: "silent",
});

process.env.R8_DB_PATH = dbPath;
const projectRequire = createRequire(path.join(rootDir, "package.json"));
const mod = { exports: {} };
new Function("require", "exports", "module", built.outputFiles[0].text)(
  projectRequire,
  mod.exports,
  mod
);
const { db: dbMod, repo, sanitize } = mod.exports;

function seedDataset(totalRows = 1200) {
  const database = dbMod.getDb();
  const now = Date.now();
  const statuses = ["approved", "approved", "approved", "pending", "archived"];
  const sources = ["form", "x", "linkedin", "producthunt", "manual"];
  const tagSets = [
    ["migration", "speed", "self-hosted"],
    ["conversion", "pricing-page", "widget"],
    ["design", "dark-mode"],
    ["roi", "moderation"],
    ["dx", "docker", "security"],
  ];

  const insert = database.prepare(`
    INSERT INTO testimonials (
      id, project_id, form_id, status, featured, source, source_url,
      rating, quote, author_name, author_role, author_company, author_handle,
      author_avatar_url, media_url, media_type, tags_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = database.transaction(() => {
    for (let i = 0; i < totalRows; i++) {
      const status = statuses[i % statuses.length];
      const featured = status === "approved" && i % 6 === 0 ? 1 : 0;
      const ts = new Date(now - i * 3600_000).toISOString();
      const rating = (i % 5) + 1;
      const tags = tagSets[i % tagSets.length];
      insert.run(
        `tst_bench_${String(i).padStart(5, "0")}`,
        "proj_demo",
        "form_demo",
        status,
        featured,
        sources[i % sources.length],
        i % 2 === 0 ? `https://x.com/user${i}/status/18900000${i}` : "",
        rating,
        `Benchmark customer quote #${i}: switched from SaaS rent to self-hosted r8 and saw faster embeds with full data ownership.`,
        `Founder ${i}`,
        "Engineering Lead",
        `Company ${i % 50}`,
        `@founder_${i}`,
        "",
        "",
        "none",
        JSON.stringify(tags),
        ts,
        ts
      );
    }
  });
  tx();
}

function measure(name, iterations, fn) {
  // Warmup
  const warmup = Math.min(20, Math.max(3, Math.floor(iterations / 10)));
  for (let i = 0; i < warmup; i++) fn(i);

  const samples = new Float64Array(iterations);
  const t0 = performance.now();
  for (let i = 0; i < iterations; i++) {
    const s0 = performance.now();
    fn(i);
    samples[i] = performance.now() - s0;
  }
  const totalMs = performance.now() - t0;
  samples.sort();
  const meanMs = totalMs / iterations;
  const p50Ms = samples[Math.floor(iterations * 0.5)];
  const p95Ms = samples[Math.floor(iterations * 0.95)];
  const opsPerSec = (iterations / totalMs) * 1000;

  return { name, iterations, totalMs, meanMs, p50Ms, p95Ms, opsPerSec };
}

try {
  seedDataset(1200);
  const project = repo.getDefaultProject();

  const results = [];

  // 1a. Public widget query (all approved, 1,200 rows in DB)
  results.push(
    measure("widget.feed(demo, all approved)", 400, () => {
      const r = repo.listApprovedTestimonialsForWidget("demo");
      if (!r || r.testimonials.length === 0) throw new Error("empty widget");
    })
  );

  // 1b. Public widget query (featured + tag filter)
  results.push(
    measure("widget.feed(demo, featured + tag)", 400, () => {
      const r = repo.listApprovedTestimonialsForWidget("demo", {
        featuredOnly: true,
        tag: "speed",
      });
      if (!r) throw new Error("missing project");
    })
  );

  // 2a. Moderation stats aggregation (1,200 rows)
  results.push(
    measure("dashboard.getDashboardStats(1200 rows)", 400, () => {
      const s = repo.getDashboardStats(project.id);
      if (s.total < 1200) throw new Error("wrong count");
    })
  );

  // 2b. Moderation inbox listing (pending filter + search)
  results.push(
    measure("dashboard.listTestimonials(pending + search)", 300, () => {
      const rows = repo.listTestimonials({
        projectId: project.id,
        status: "pending",
        search: "Company 12",
      });
      if (!Array.isArray(rows)) throw new Error("not array");
    })
  );

  // 3. XSS & URL sanitization hot path
  const xssPayloads = [
    '<script>alert("xss")</script>Switched from Senja to r8 in 2 minutes!',
    '<img src=x onerror="alert(1)">Great Wall of Love & fast embeds',
    '<svg onload=alert(1)><style>body{display:none}</style></svg>Clean typography',
    "Plain realistic customer quote with zero HTML tags at all — 5 stars!",
  ];
  const validUrls = [
    "https://x.com/marcuschen_dev/status/1890123456789",
    "https://www.linkedin.com/posts/priya-nair-saas-proof",
    "/api/uploads/1733320000000-abcdef123456.mp4",
  ];
  results.push(
    measure("sanitize.hotPath(quote+text+url+tags)", 5000, (i) => {
      sanitize.sanitizeQuote(xssPayloads[i % xssPayloads.length]);
      sanitize.sanitizePlainText("<b>Elena Rostova</b>\u0000", 100);
      sanitize.sanitizeUrl(validUrls[i % validUrls.length], {
        allowRelativeUpload: true,
      });
      sanitize.sanitizeTags(["<b>Fast</b>", "self-hosted", "widget", "FAST"]);
    })
  );

  // 4. Public submission + approval + archive + delete workflow
  results.push(
    measure("workflow.submit->approve->archive->delete", 200, (i) => {
      const created = repo.submitPublicTestimonial("demo", {
        rating: 5,
        quote: `<b>Bench workflow #${i}</b> — testing submission & moderation latency.`,
        authorName: `Bench User ${i}`,
        authorRole: "Founder",
        authorCompany: "BenchCo",
      });
      repo.updateTestimonial(created.id, { status: "approved", featured: true });
      repo.updateTestimonial(created.id, { status: "archived" });
      repo.deleteTestimonial(created.id);
    })
  );

  console.log("\n=== r8 Benchmark Results (1,200 seeded rows) ===");
  console.log(
    "Benchmark".padEnd(46),
    "mean (ms)".padStart(10),
    "p95 (ms)".padStart(10),
    "ops/sec".padStart(12)
  );
  console.log("-".repeat(82));
  for (const r of results) {
    console.log(
      r.name.padEnd(46),
      r.meanMs.toFixed(4).padStart(10),
      r.p95Ms.toFixed(4).padStart(10),
      Math.round(r.opsPerSec).toLocaleString("en-US").padStart(12)
    );
  }
  console.log("");
} finally {
  dbMod.closeDbForTests();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
