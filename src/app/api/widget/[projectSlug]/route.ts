import { NextRequest, NextResponse } from "next/server";
import { canUseEnterpriseFeature } from "@ee/index";
import {
  getRepositoryVersionTag,
  listApprovedTestimonialsForWidget,
} from "@/lib/repository";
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
    const rawLimit = searchParams.get("limit");
    const limit = rawLimit ? Number(rawLimit) : undefined;

    const result = listApprovedTestimonialsForWidget(projectSlug, {
      featuredOnly,
      tag,
      limit,
    });

    if (!result) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const canRemoveBadge = canUseEnterpriseFeature("remove_badge");
    const showBadge = !(canRemoveBadge && searchParams.get("hideBadge") === "true");
    const layout = sanitizeWidgetLayout(searchParams.get("layout"));
    const theme = sanitizeWidgetTheme(searchParams.get("theme"));
    const accent = sanitizeHexColor(searchParams.get("accent"), result.project.accentColor);
    const radius = clampRadius(searchParams.get("radius"), 16);

    const etag = `W/"r8-${result.project.slug}-${getRepositoryVersionTag()}-${featuredOnly ? 1 : 0}-${tag ?? ""}-${layout}-${theme}-${showBadge ? 1 : 0}"`;
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=15, s-maxage=60, stale-while-revalidate=300",
      ETag: etag,
    };

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, { status: 304, headers });
    }

    const count = result.testimonials.length;
    const avgRating =
      count > 0
        ? Number((result.testimonials.reduce((acc, t) => acc + t.rating, 0) / count).toFixed(2))
        : 0;

    return NextResponse.json(
      {
        project: result.project,
        testimonials: result.testimonials,
        meta: { count, avgRating, showBadge, layout, theme, accent, radius },
      },
      { headers }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid project slug" },
      { status: 400 }
    );
  }
}
