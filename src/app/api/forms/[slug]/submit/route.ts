import { NextRequest, NextResponse } from "next/server";
import { getCollectionFormBySlug, submitPublicTestimonial } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const form = getCollectionFormBySlug(slug);
    if (!form) {
      return NextResponse.json({ error: "Collection form not found" }, { status: 404 });
    }

    const body = await request.json();
    const created = submitPublicTestimonial(slug, {
      rating: body.rating,
      quote: body.quote,
      authorName: body.authorName,
      authorRole: body.authorRole ?? "",
      authorCompany: body.authorCompany ?? "",
      authorHandle: body.authorHandle ?? "",
      authorAvatarUrl: body.authorAvatarUrl ?? "",
      mediaUrl: body.mediaUrl ?? "",
      mediaType: body.mediaType ?? "none",
      tags: body.tags ?? [],
    });

    return NextResponse.json(
      {
        testimonial: created,
        thankYouMessage: form.thankYouMessage,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit testimonial" },
      { status: 400 }
    );
  }
}
