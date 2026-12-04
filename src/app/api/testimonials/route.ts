import { NextRequest, NextResponse } from "next/server";
import { handleJson } from "@/lib/http";
import { createTestimonial, getDashboardStats, listTestimonials } from "@/lib/repository";
import type { ModerationStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
const ALLOWED_STATUSES = new Set(["all", "pending", "approved", "archived"]);

export const GET = (request: NextRequest) =>
  handleJson(() => {
    const { searchParams } = new URL(request.url);
    const rawStatus = searchParams.get("status") || "all";
    if (!ALLOWED_STATUSES.has(rawStatus)) {
      return NextResponse.json({ error: "Invalid status filter" }, { status: 400 });
    }
    return NextResponse.json({
      testimonials: listTestimonials({
        status: rawStatus as ModerationStatus | "all",
        featured: searchParams.get("featured") === "true" || undefined,
        search: searchParams.get("search") || undefined,
      }),
      stats: getDashboardStats(),
    });
  }, "Failed to list testimonials");

export const POST = (request: NextRequest) =>
  handleJson(async () => {
    const body = await request.json();
    // Public submission invariant: ALWAYS force pending & unfeatured regardless of body fields
    const testimonial = createTestimonial({
      ...body,
      status: "pending",
      featured: false,
      source: body.source ?? "manual",
      rating: body.rating ?? 5,
    });
    return NextResponse.json({ testimonial }, { status: 201 });
  }, "Invalid testimonial payload");
