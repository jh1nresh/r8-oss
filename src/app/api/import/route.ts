import { NextRequest, NextResponse } from "next/server";
import { createTestimonial } from "@/lib/repository";
import { importFromSocialUrl } from "@/lib/social-import";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Mode 1: Parse a social URL (returns prefilled preview for editor)
    if (body.mode === "parse" || (!body.save && body.url)) {
      const parsed = await importFromSocialUrl(body.url);
      return NextResponse.json({ preview: parsed });
    }

    // Mode 2: Save imported social testimonial into DB
    const created = createTestimonial({
      projectId: body.projectId,
      status: body.status === "approved" ? "approved" : "pending",
      featured: Boolean(body.featured),
      source: body.source || "manual",
      sourceUrl: body.sourceUrl || body.url || "",
      rating: body.rating ?? 5,
      quote: body.quote,
      authorName: body.authorName,
      authorRole: body.authorRole ?? "",
      authorCompany: body.authorCompany ?? "",
      authorHandle: body.authorHandle ?? "",
      authorAvatarUrl: body.authorAvatarUrl ?? "",
      tags: body.tags ?? [],
    });

    return NextResponse.json({ testimonial: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Social import failed" },
      { status: 400 }
    );
  }
}
