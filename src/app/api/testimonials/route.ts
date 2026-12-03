import { NextRequest, NextResponse } from "next/server";
import {
  createTestimonial,
  getDashboardStats,
  listTestimonials,
} from "@/lib/repository";
import type { ModerationStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawStatus = searchParams.get("status") || "all";
    const search = searchParams.get("search") || undefined;
    const featured = searchParams.get("featured") === "true";

    const allowedStatuses = new Set(["all", "pending", "approved", "archived"]);
    if (!allowedStatuses.has(rawStatus)) {
      return NextResponse.json(
        { error: "Invalid status filter" },
        { status: 400 }
      );
    }

    const testimonials = listTestimonials({
      status: rawStatus as ModerationStatus | "all",
      featured: featured || undefined,
      search,
    });
    const stats = getDashboardStats();

    return NextResponse.json({ testimonials, stats });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list testimonials" },
      { status: 400 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = createTestimonial({
      projectId: body.projectId,
      formId: body.formId ?? null,
      status: body.status ?? "pending",
      featured: Boolean(body.featured),
      source: body.source ?? "manual",
      sourceUrl: body.sourceUrl ?? "",
      rating: body.rating ?? 5,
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

    return NextResponse.json({ testimonial: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid testimonial payload" },
      { status: 400 }
    );
  }
}
