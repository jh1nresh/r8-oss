import { NextRequest, NextResponse } from "next/server";
import { handleJson } from "@/lib/http";
import { getCollectionFormBySlug, submitPublicTestimonial } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const POST = (request: NextRequest, { params }: { params: Promise<{ slug: string }> }) =>
  handleJson(async () => {
    const { slug } = await params;
    const form = getCollectionFormBySlug(slug);
    if (!form) return NextResponse.json({ error: "Collection form not found" }, { status: 404 });
    const testimonial = submitPublicTestimonial(slug, await request.json());
    return NextResponse.json({ testimonial, thankYouMessage: form.thankYouMessage }, { status: 201 });
  }, "Failed to submit testimonial");
