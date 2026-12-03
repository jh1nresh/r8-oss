import { NextRequest, NextResponse } from "next/server";
import {
  deleteTestimonial,
  getTestimonialById,
  updateTestimonial,
} from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const item = getTestimonialById(id);
  if (!item) {
    return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  }
  return NextResponse.json({ testimonial: item });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = updateTestimonial(id, {
      status: body.status,
      featured: body.featured,
      rating: body.rating,
      quote: body.quote,
      authorName: body.authorName,
      authorRole: body.authorRole,
      authorCompany: body.authorCompany,
      authorHandle: body.authorHandle,
      authorAvatarUrl: body.authorAvatarUrl,
      sourceUrl: body.sourceUrl,
      mediaUrl: body.mediaUrl,
      mediaType: body.mediaType,
      tags: body.tags,
    });

    if (!updated) {
      return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
    }
    return NextResponse.json({ testimonial: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update testimonial" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = deleteTestimonial(id);
  if (!deleted) {
    return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id });
}
