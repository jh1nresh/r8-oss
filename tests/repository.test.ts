import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { canUseEnterpriseFeature, getEnterpriseEntitlements } from "@ee/index";
import { closeDbForTests } from "@/lib/db";
import {
  createCollectionForm,
  createTestimonial,
  deleteCollectionForm,
  deleteTestimonial,
  getDefaultProject,
  listApprovedTestimonialsForWidget,
  listTestimonials,
  submitPublicTestimonial,
  updateCollectionForm,
  updateTestimonial,
} from "@/lib/repository";

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "r8-repo-test-"));
  process.env.R8_DB_PATH = path.join(tmpDir, "test.db");
  closeDbForTests();
});

afterEach(() => {
  closeDbForTests();
  delete process.env.R8_DB_PATH;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Moderation State Transitions & Widget Isolation", () => {
  it("never returns pending or archived testimonials in the public widget query", () => {
    const project = getDefaultProject();
    const all = listTestimonials({ projectId: project.id, status: "all" });

    // Seed includes approved, pending, and archived items
    expect(all.some((t) => t.status === "pending")).toBe(true);
    expect(all.some((t) => t.status === "archived")).toBe(true);
    expect(all.some((t) => t.status === "approved")).toBe(true);

    const widget = listApprovedTestimonialsForWidget(project.slug);
    expect(widget).not.toBeNull();
    expect(widget!.testimonials.length).toBeGreaterThan(0);

    // Every single returned record MUST be approved
    for (const item of widget!.testimonials) {
      expect(item.status).toBe("approved");
    }

    const nonApprovedIds = new Set(
      all.filter((t) => t.status !== "approved").map((t) => t.id)
    );
    for (const item of widget!.testimonials) {
      expect(nonApprovedIds.has(item.id)).toBe(false);
    }
  });

  it("enforces pending -> approved -> archived lifecycle cleanly", () => {
    const submitted = submitPublicTestimonial("demo", {
      rating: 5,
      quote: "<b>Love this tool</b> — saved us $60/mo right away!",
      authorName: "Taylor Morgan",
      authorRole: "Founder",
      authorCompany: "Pulse",
    });

    // Public submission MUST start in pending & unfeatured & sanitized
    expect(submitted.status).toBe("pending");
    expect(submitted.featured).toBe(false);
    expect(submitted.quote).not.toContain("<b>");

    // Must NOT appear in public widget while pending
    let widget = listApprovedTestimonialsForWidget("demo")!;
    expect(widget.testimonials.some((t) => t.id === submitted.id)).toBe(false);

    // Approve + feature
    const approved = updateTestimonial(submitted.id, {
      status: "approved",
      featured: true,
    })!;
    expect(approved.status).toBe("approved");
    expect(approved.featured).toBe(true);

    widget = listApprovedTestimonialsForWidget("demo")!;
    expect(widget.testimonials.some((t) => t.id === submitted.id)).toBe(true);

    // Archive: MUST disappear from widget AND automatically clear featured flag
    const archived = updateTestimonial(submitted.id, {
      status: "archived",
    })!;
    expect(archived.status).toBe("archived");
    expect(archived.featured).toBe(false);

    widget = listApprovedTestimonialsForWidget("demo")!;
    expect(widget.testimonials.some((t) => t.id === submitted.id)).toBe(false);

    // Delete cleanly
    expect(deleteTestimonial(submitted.id)).toBe(true);
  });

  it("rejects SQL injection payloads in search and slugs", () => {
    const project = getDefaultProject();
    const injected = listTestimonials({
      projectId: project.id,
      search: "'; DROP TABLE testimonials; --",
    });
    expect(Array.isArray(injected)).toBe(true);
    // Table still intact
    expect(listTestimonials({ projectId: project.id }).length).toBeGreaterThan(0);

    expect(() =>
      listApprovedTestimonialsForWidget("demo' OR '1'='1")
    ).toThrow();
  });

  it("supports creating, updating, and deleting collection forms with unique slugs", () => {
    const created = createCollectionForm({
      slug: "launch-week",
      title: "Launch Week Feedback",
      subtitle: "Tell us what stood out",
      prompts: ["What did you love?", "What should we build next?"],
    });
    expect(created.slug).toBe("launch-week");
    expect(created.prompts.length).toBe(2);

    // Duplicate slug rejected
    expect(() =>
      createCollectionForm({
        slug: "launch-week",
        title: "Duplicate",
      })
    ).toThrow();

    const updated = updateCollectionForm("launch-week", {
      title: "Updated Launch Feedback",
      allowVideo: false,
    })!;
    expect(updated.title).toBe("Updated Launch Feedback");
    expect(updated.allowVideo).toBe(false);

    expect(deleteCollectionForm("launch-week")).toBe(true);
  });

  it("rejects invalid ratings and javascript: URLs at the repository layer", () => {
    expect(() =>
      createTestimonial({
        rating: 6,
        quote: "Rating out of bounds",
        authorName: "Bad Actor",
      })
    ).toThrow();

    expect(() =>
      createTestimonial({
        rating: 5,
        quote: "Trying XSS via avatar URL",
        authorName: "Bad Actor",
        authorAvatarUrl: "javascript:alert(1)",
      })
    ).toThrow();
  });
});

describe("Enterprise / Open-Core Boundary (ee/)", () => {
  it("defaults to community tier with viral badge enabled", () => {
    const ent = getEnterpriseEntitlements("");
    expect(ent.tier).toBe("community");
    expect(ent.features.remove_badge).toBe(false);
    expect(canUseEnterpriseFeature("remove_badge", "")).toBe(false);
  });

  it("unlocks pro and enterprise features when a valid key format is provided", () => {
    const pro = getEnterpriseEntitlements("r8_pro_1234567890abcdef");
    expect(pro.tier).toBe("pro");
    expect(pro.features.remove_badge).toBe(true);
    expect(pro.features.team_seats).toBe(false);

    const ent = getEnterpriseEntitlements("r8_ent_1234567890abcdef");
    expect(ent.tier).toBe("enterprise");
    expect(ent.features.team_seats).toBe(true);
  });
});
