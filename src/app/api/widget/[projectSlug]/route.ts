import { NextRequest, NextResponse } from "next/server";
import { canUseEnterpriseFeature } from "@ee/index";
import { listApprovedTestimonialsForWidget } from "@/lib/repository";
import {
  clampRadius,
  sanitizeHexColor,
  sanitizeWidgetLayout,
  sanitizeWidgetTheme,
} from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectSlug: string }> }
) {
  try {
    const { projectSlug } = await context.params;
    const { searchParams } = new URL(request.url);
    const featuredOnly = searchParams.get("featured") === "true";
    const tag = searchParams.get("tag") || undefined;

    const result = listApprovedTestimonialsForWidget(projectSlug, {
      featuredOnly,
      tag,
    });

    if (!result) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const canRemoveBadge = canUseEnterpriseFeature("remove_badge");
    const hideBadgeRequested = searchParams.get("hideBadge") === "true";
    const showBadge = !(canRemoveBadge && hideBadgeRequested);

    const avgRating =
      result.testimonials.length > 0
        ? Number(
            (
              result.testimonials.reduce((acc, t) => acc + t.rating, 0) /
              result.testimonials.length
            ).toFixed(2)
          )
        : 5;

    return NextResponse.json(
      {
        project: result.project,
        testimonials: result.testimonials,
        meta: {
          count: result.testimonials.length,
          avgRating,
          showBadge,
          layout: sanitizeWidgetLayout(searchParams.get("layout")),
          theme: sanitizeWidgetTheme(searchParams.get("theme")),
          accent: sanitizeHexColor(
            searchParams.get("accent"),
            result.project.accentColor
          ),
          radius: clampRadius(searchParams.get("radius"), 16),
        },
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid project slug" },
      { status: 400 }
    );
  }
}
