import { notFound } from "next/navigation";
import { canUseEnterpriseFeature } from "@ee/index";
import { EmbedResizer } from "@/components/EmbedResizer";
import { WallOfLove } from "@/components/WallOfLove";
import { normalizeAccent } from "@/lib/ui";
import { listApprovedTestimonialsForWidget } from "@/lib/repository";
import {
  clampRadius,
  sanitizeHexColor,
  sanitizeWidgetLayout,
  sanitizeWidgetTheme,
} from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const pick = (val: string | string[] | undefined) => (Array.isArray(val) ? val[0] : val);

export default async function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { projectSlug } = await params;
  const query = await searchParams;

  let data;
  try {
    data = listApprovedTestimonialsForWidget(projectSlug, {
      featuredOnly: pick(query.featured) === "true",
      tag: pick(query.tag),
    });
  } catch {
    notFound();
  }
  if (!data) notFound();

  const layout = sanitizeWidgetLayout(pick(query.layout));
  const theme = sanitizeWidgetTheme(pick(query.theme));
  const accent = sanitizeHexColor(pick(query.accent), normalizeAccent(data.project.accentColor));
  const radius = clampRadius(pick(query.radius), 12);
  const showRatings = pick(query.ratings) !== "false";
  const showDates = pick(query.dates) !== "false";
  const embedId = pick(query.embedId);
  const showBadge = !(canUseEnterpriseFeature("remove_badge") && pick(query.hideBadge) === "true");

  return (
    <main
      className={`min-h-[100dvh] w-full p-4 sm:p-6 ${
        theme === "dark" ? "bg-[#141415] text-[#EDEDED]" : "bg-[#FAFAFA] text-[#171717]"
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
