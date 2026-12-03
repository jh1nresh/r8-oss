import fs from "fs";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDbForTests } from "@/lib/db";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as submitFormPost } from "@/app/api/forms/[slug]/submit/route";
import { GET as widgetGet } from "@/app/api/widget/[projectSlug]/route";
import { PATCH as testimonialPatch } from "@/app/api/testimonials/[id]/route";
import { POST as importPost } from "@/app/api/import/route";
import { POST as formsPost } from "@/app/api/forms/route";

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "r8-api-test-"));
  process.env.R8_DB_PATH = path.join(tmpDir, "api-test.db");
  closeDbForTests();
});

afterEach(() => {
  closeDbForTests();
  delete process.env.R8_DB_PATH;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("API Route Integration", () => {
  it("GET /api/health returns service status and starter stats", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.service).toBe("r8");
    expect(body.stats.approved).toBeGreaterThan(0);
    expect(body.stats.pending).toBeGreaterThan(0);
  });

  it("public form submission enforces pending status, sanitizes XSS, and isolates widget until approved", async () => {
    // 1. Reject javascript: avatar URL with HTTP 400
    const badReq = new NextRequest("http://localhost:3102/api/forms/demo/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rating: 5,
        quote: "Trying to inject javascript URL",
        authorName: "Mallory",
        authorAvatarUrl: "javascript:alert(1)",
      }),
    });
    const badRes = await submitFormPost(badReq, {
      params: Promise.resolve({ slug: "demo" }),
    });
    expect(badRes.status).toBe(400);

    // 2. Submit legitimate testimonial with embedded XSS tag
    const req = new NextRequest("http://localhost:3102/api/forms/demo/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rating: 5,
        quote: '<script>alert("pwn")</script>Best open-source Wall of Love I have used.',
        authorName: "<b>Riley</b>",
        authorRole: "Staff Engineer",
        authorCompany: "Beacon",
        status: "approved", // attacker tries to force approved -> MUST be ignored!
      }),
    });

    const submitRes = await submitFormPost(req, {
      params: Promise.resolve({ slug: "demo" }),
    });
    expect(submitRes.status).toBe(201);
    const { testimonial } = await submitRes.json();
    expect(testimonial.status).toBe("pending");
    expect(testimonial.quote).not.toContain("<script>");
    expect(testimonial.authorName).toBe("Riley");

    // 3. Public widget endpoint MUST NOT expose pending submission
    const widgetBeforeRes = await widgetGet(
      new NextRequest("http://localhost:3102/api/widget/demo"),
      { params: Promise.resolve({ projectSlug: "demo" }) }
    );
    expect(widgetBeforeRes.status).toBe(200);
    const widgetBefore = await widgetBeforeRes.json();
    expect(
      widgetBefore.testimonials.every((t: { status: string }) => t.status === "approved")
    ).toBe(true);
    expect(
      widgetBefore.testimonials.some((t: { id: string }) => t.id === testimonial.id)
    ).toBe(false);

    // 4. Approve via moderation API
    const approveRes = await testimonialPatch(
      new NextRequest(`http://localhost:3102/api/testimonials/${testimonial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      }),
      { params: Promise.resolve({ id: testimonial.id }) }
    );
    expect(approveRes.status).toBe(200);

    // 5. Now it appears in public widget
    const widgetAfterRes = await widgetGet(
      new NextRequest("http://localhost:3102/api/widget/demo"),
      { params: Promise.resolve({ projectSlug: "demo" }) }
    );
    const widgetAfter = await widgetAfterRes.json();
    expect(
      widgetAfter.testimonials.some((t: { id: string }) => t.id === testimonial.id)
    ).toBe(true);

    // 6. Archive via moderation API -> removed from public widget again
    await testimonialPatch(
      new NextRequest(`http://localhost:3102/api/testimonials/${testimonial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      }),
      { params: Promise.resolve({ id: testimonial.id }) }
    );

    const widgetArchivedRes = await widgetGet(
      new NextRequest("http://localhost:3102/api/widget/demo"),
      { params: Promise.resolve({ projectSlug: "demo" }) }
    );
    const widgetArchived = await widgetArchivedRes.json();
    expect(
      widgetArchived.testimonials.some((t: { id: string }) => t.id === testimonial.id)
    ).toBe(false);
  });

  it("social import API rejects javascript: URLs and saves sanitized LinkedIn imports", async () => {
    const badRes = await importPost(
      new NextRequest("http://localhost:3102/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "parse", url: "javascript:alert(1)" }),
      })
    );
    expect(badRes.status).toBe(400);

    const parseRes = await importPost(
      new NextRequest("http://localhost:3102/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "parse",
          url: "https://www.linkedin.com/posts/jamie-park-r8-launch",
        }),
      })
    );
    expect(parseRes.status).toBe(200);
    const { preview } = await parseRes.json();
    expect(preview.source).toBe("linkedin");

    const saveRes = await importPost(
      new NextRequest("http://localhost:3102/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          save: true,
          status: "approved",
          source: "linkedin",
          sourceUrl: "https://www.linkedin.com/posts/jamie-park-r8-launch",
          authorName: "Jamie Park",
          quote: "Cleanest self-hosted testimonial widget out there.",
          rating: 5,
        }),
      })
    );
    expect(saveRes.status).toBe(201);
  });

  it("rejects invalid form slugs on POST /api/forms", async () => {
    const res = await formsPost(
      new NextRequest("http://localhost:3102/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "../evil-slug",
          title: "Bad Form",
        }),
      })
    );
    expect(res.status).toBe(400);
  });
});
