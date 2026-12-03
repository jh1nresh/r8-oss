import { notFound } from "next/navigation";
import { canUseEnterpriseFeature } from "@ee/index";
import { EmbedResizer } from "@/components/EmbedResizer";
import { WallOfLove } from "@/components/WallOfLove";
import { listApprovedTestimonialsForWidget } from "@/lib/repository";
import {
  clampRadius,
  sanitizeHexColor,
  sanitizeWidgetLayout,
  sanitizeWidgetTheme,
} from "@/lib/sanitize";

export const dynamic = "force-dynamic";

interface EmbedPageProps {
  params: Promise<{ projectSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function EmbedPage({
  params,
  searchParams,
}: EmbedPageProps) {
  const { projectSlug } = await params;
  const query = await searchParams;

  const featuredOnly = pickParam(query.featured) === "true";
  const tag = pickParam(query.tag);

  let data;
  try {
    data = listApprovedTestimonialsForWidget(projectSlug, { featuredOnly, tag });
  } catch {
    notFound();
  }
  if (!data) {
    notFound();
  }

  const layout = sanitizeWidgetLayout(pickParam(query.layout));
  const theme = sanitizeWidgetTheme(pickParam(query.theme));
  const projectDefaultAccent =
    data.project.accentColor.toUpperCase() === "#E5482E"
      ? "#1D4ED8"
      : data.project.accentColor;
  const accent = sanitizeHexColor(pickParam(query.accent), projectDefaultAccent);
  const radius = clampRadius(pickParam(query.radius), 12);
  const showRatings = pickParam(query.ratings) !== "false";
  const showDates = pickParam(query.dates) !== "false";
  const embedId = pickParam(query.embedId);

  const canRemoveBadge = canUseEnterpriseFeature("remove_badge");
  const hideBadgeRequested = pickParam(query.hideBadge) === "true";
  const showBadge = !(canRemoveBadge && hideBadgeRequested);

  const dark = theme === "dark";

  return (
    <main
      className={`min-h-screen w-full p-4 sm:p-6 ${
        dark ? "bg-[#141415] text-[#EDEDED]" : "bg-[#FAFAFA] text-[#171717]"
      }`}
    >
      <EmbedResizer embedId={embedId}>
        <div className="mx-auto max-w-6xl">
          <WallOfLove
            testimonials={data.testimonials}
            layout={layout}
            theme={theme}
            accentColor={accent}
            radius={radius}
            showRatings={showRatings}
            showDates={showDates}
            showBadge={showBadge}
            projectName={data.project.name}
          />
        </div>
      </EmbedResizer>
    </main>
  );
}
