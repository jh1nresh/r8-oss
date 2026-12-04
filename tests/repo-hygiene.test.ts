import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { resolveDbPath } from "@/lib/db";
import { getUploadDir } from "@/lib/storage";

const ROOT = path.resolve(__dirname, "..");

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

describe("Repo Hygiene & Mechanically Enforced Instruction Gates", () => {
  it("anchors /data/ and /uploads/ in .gitignore so src/app/api/uploads/* is always tracked", () => {
    const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
    const lines = gitignore.split(/\r?\n/).map((l) => l.trim());

    expect(lines).toContain("/data/");
    expect(lines).toContain("/uploads/");
    expect(lines).not.toContain("data/");
    expect(lines).not.toContain("uploads/");
    expect(lines).toContain(".env");
    expect(lines).toContain("*.db");

    const tracked = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" })
      .split(/\r?\n/)
      .filter(Boolean);

    expect(tracked).toContain("src/app/api/uploads/route.ts");
    expect(tracked).toContain("src/app/api/uploads/[filename]/route.ts");
  });

  it("tracks zero .env files or SQLite database files in git", () => {
    const tracked = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" })
      .split(/\r?\n/)
      .filter(Boolean);

    const forbidden = tracked.filter(
      (f) =>
        /(?:^|\/)\.env(?:\..+)?$/.test(f) &&
        !f.endsWith(".env.example")
    );
    const trackedDbs = tracked.filter((f) => /\.(db|db-shm|db-wal|sqlite|sqlite3)$/.test(f));

    expect(forbidden).toEqual([]);
    expect(trackedDbs).toEqual([]);
  });

  it("ships the full GNU AGPL-3.0 LICENSE text", () => {
    const license = fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8");
    expect(license.length).toBeGreaterThan(30_000);
    expect(license).toContain("GNU AFFERO GENERAL PUBLIC LICENSE");
    expect(license).toContain("Version 3, 19 November 2007");
  });

  it("maintains Vercel serverless /tmp safety and Node 22 engine pinning", () => {
    const prevVercel = process.env.VERCEL;
    const prevDb = process.env.R8_DB_PATH;
    const prevUpload = process.env.R8_UPLOAD_DIR;
    try {
      delete process.env.R8_DB_PATH;
      delete process.env.R8_UPLOAD_DIR;
      process.env.VERCEL = "1";

      expect(resolveDbPath()).toBe("/tmp/r8/r8.db");
      expect(getUploadDir()).toBe("/tmp/r8/uploads");
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevDb === undefined) delete process.env.R8_DB_PATH;
      else process.env.R8_DB_PATH = prevDb;
      if (prevUpload === undefined) delete process.env.R8_UPLOAD_DIR;
      else process.env.R8_UPLOAD_DIR = prevUpload;
    }

    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    expect(pkg.engines?.node).toBe("22.x");

    const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    expect(nextConfig).toContain("process.env.VERCEL ? undefined : \"standalone\"");
    expect(nextConfig).toContain("better-sqlite3");
  });

  it("preserves clean Open-Core ee/ isolation boundary", () => {
    const eeSource = fs.readFileSync(path.join(ROOT, "ee/index.ts"), "utf8");
    // ee/ must stay pure entitlement logic without importing core DB or UI
    expect(eeSource).not.toMatch(/from\s+["']@\//);
    expect(eeSource).not.toMatch(/better-sqlite3/);
    expect(eeSource).toContain("getEnterpriseEntitlements");
    expect(eeSource).toContain("canUseEnterpriseFeature");
  });

  it("keeps Postgres schema parity with SQLite tables and indexes", () => {
    const pgSchema = fs.readFileSync(path.join(ROOT, "db/schema.postgres.sql"), "utf8");
    for (const table of ["projects", "collection_forms", "testimonials"]) {
      expect(pgSchema).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
    expect(pgSchema).toContain("idx_testimonials_project_status");
    expect(pgSchema).toContain("CHECK (status IN ('pending', 'approved', 'archived'))");
    expect(pgSchema).toContain("CHECK (rating >= 1 AND rating <= 5)");
  });

  it("blocks unslop & security regressions across src/ (no dangerouslySetInnerHTML, no transition-all, no AI-slop gradients)", () => {
    const files = walkFiles(path.join(ROOT, "src"), [".ts", ".tsx", ".css"]);
    const violations: string[] = [];

    for (const file of files) {
      const rel = path.relative(ROOT, file);
      const text = fs.readFileSync(file, "utf8");
      if (text.includes("dangerouslySetInnerHTML")) {
        violations.push(`${rel}: dangerouslySetInnerHTML`);
      }
      if (/\btransition-all\b|transition:\s*all\b/.test(text)) {
        violations.push(`${rel}: transition-all`);
      }
      if (/\b(?:from|via|to)-(?:purple|violet|fuchsia|pink)-\d{3}\b/.test(text)) {
        violations.push(`${rel}: purple/pink AI-slop gradient`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("prevents Server Component pages from importing non-component helpers from 'use client' modules", () => {
    const pages = walkFiles(path.join(ROOT, "src/app"), ["page.tsx"]);
    const badImports: string[] = [];

    for (const page of pages) {
      const text = fs.readFileSync(page, "utf8");
      if (/from\s+["']@\/components\/WallOfLove["']/.test(text)) {
        const match = text.match(/import\s+\{([^}]+)\}\s+from\s+["']@\/components\/WallOfLove["']/);
        if (match && /\b(UI|normalizeAccent|formatCount|pluralize|STUDIO_INK_SWATCHES)\b/.test(match[1])) {
          badImports.push(`${path.relative(ROOT, page)}: imports helper from client module WallOfLove`);
        }
      }
    }

    expect(badImports).toEqual([]);
  });
});
