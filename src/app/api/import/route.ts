import { NextRequest, NextResponse } from "next/server";
import { handleJson } from "@/lib/http";
import { createTestimonial } from "@/lib/repository";
import { importFromSocialUrl } from "@/lib/social-import";

export const dynamic = "force-dynamic";

export const POST = (request: NextRequest) =>
  handleJson(async () => {
    const body = await request.json();
    if (body.mode === "parse" || (!body.save && body.url)) {
      return NextResponse.json({ preview: await importFromSocialUrl(body.url) });
    }
    const testimonial = createTestimonial({
      ...body,
      status: body.status === "approved" ? "approved" : "pending",
      featured: Boolean(body.featured),
      source: body.source || "manual",
      sourceUrl: body.sourceUrl || body.url || "",
      rating: body.rating ?? 5,
    });
    return NextResponse.json({ testimonial }, { status: 201 });
  }, "Social import failed");
