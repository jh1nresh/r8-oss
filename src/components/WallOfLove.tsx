"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowRight, Award, ExternalLink, GalleryHorizontalEnd,
  LayoutGrid, Moon, Play, Quote, Sun, Volume2,
} from "lucide-react";
import type { Testimonial, TestimonialSource, WidgetLayout, WidgetTheme } from "@/lib/types";
import { STUDIO_INK_SWATCHES, UI, formatCount, normalizeAccent, pluralize } from "@/lib/ui";
import { BrandMark } from "./BrandMark";
import { StarRating } from "./StarRating";

export { STUDIO_INK_SWATCHES, UI, formatCount, normalizeAccent, pluralize };

export const LAYOUT_OPTIONS: { id: WidgetLayout; label: string; icon: typeof LayoutGrid }[] = [
  { id: "masonry", label: "Masonry", icon: LayoutGrid },
  { id: "marquee", label: "Marquee", icon: GalleryHorizontalEnd },
  { id: "carousel", label: "Spotlight", icon: Quote },
  { id: "badge", label: "Compact badge", icon: Award },
];

export const AVATAR_TONES = [
  "bg-[#C26243] text-[#FAFAFA]", "bg-[#3B6E5C] text-[#FAFAFA]", "bg-[#9A6B32] text-[#FAFAFA]",
  "bg-[#4A5D7E] text-[#FAFAFA]", "bg-[#7D4E57] text-[#FAFAFA]", "bg-[#5A6B47] text-[#FAFAFA]",
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = Array.from(parts[0]);
  if (parts.length === 1) return first.slice(0, 2).join("").toUpperCase();
  return `${first[0] ?? ""}${Array.from(parts[parts.length - 1])[0] ?? ""}`.toUpperCase();
}

export function toneForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function formatShortDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));
  } catch {
    return "";
  }
}

const SOURCE_LABELS: Record<TestimonialSource, string> = {
  x: "X", linkedin: "LinkedIn", producthunt: "Product Hunt", form: "Direct", manual: "Customer",
};
export const sourceLabel = (source: TestimonialSource): string => SOURCE_LABELS[source] ?? "Customer";

export function AuthorAvatar({
  item,
  size = 36,
}: {
  item: Pick<Testimonial, "authorName" | "authorAvatarUrl">;
  size?: 32 | 36 | 40;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const dim = size === 40 ? "h-10 w-10 text-[13px]" : size === 32 ? "h-8 w-8 text-[12px]" : "h-9 w-9 text-[12px]";
  if (item.authorAvatarUrl && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.authorAvatarUrl}
        alt={item.authorName}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        className={`${dim} shrink-0 rounded-full object-cover ring-1 ring-[#171717]/[0.08]`}
        loading="lazy"
      />
    );
  }
  return (
    <div className={`flex ${dim} shrink-0 items-center justify-center rounded-full font-medium ${toneForName(item.authorName)}`} aria-hidden="true">
      {getInitials(item.authorName)}
    </div>
  );
}

export function ThemeToggle({
  theme, onChange, compact = true,
}: { theme: WidgetTheme; onChange: (next: WidgetTheme) => void; compact?: boolean }) {
  const cls = (active: boolean, isDark: boolean) =>
    compact
      ? `inline-flex h-7 items-center gap-2 rounded-[4px] px-3 text-[12px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${
          active ? (isDark ? "bg-[#171717] text-white" : "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]") : "text-[#737373] hover:text-[#171717]"
        }`
      : `inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[13px] font-medium transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${
          active ? (isDark ? "border-[#171717] bg-[#171717] text-white" : "border-[#171717]/20 bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]") : "border-[#171717]/[0.08] bg-[#FAFAFA] text-[#525252] hover:text-[#171717]"
        }`;
  return (
    <div className={compact ? "inline-flex items-center rounded-[8px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-1" : "grid grid-cols-2 gap-2"}>
      <button type="button" onClick={() => onChange("light")} className={cls(theme === "light", false)}><Sun size={16} strokeWidth={1.5} />Light</button>
      <button type="button" onClick={() => onChange("dark")} className={cls(theme === "dark", true)}><Moon size={16} strokeWidth={1.5} />Dark</button>
    </div>
  );
}

export function TestimonialCard({
  item, dark = false, radius = 12, accentColor = "#1D4ED8",
  showRatings = true, showDates = true, fixedWidth = false, dateOverride, elevated = false,
}: {
  item: Pick<Testimonial, "rating" | "quote" | "authorName" | "authorRole" | "authorCompany" | "authorHandle" | "authorAvatarUrl" | "source" | "sourceUrl" | "featured" | "mediaUrl" | "mediaType" | "createdAt">;
  dark?: boolean; radius?: number; accentColor?: string; showRatings?: boolean; showDates?: boolean; fixedWidth?: boolean; dateOverride?: string; elevated?: boolean;
}) {
  const surface = dark
    ? "bg-[#19191B] border-[#EDEDED]/[0.08] text-[#EDEDED] hover:border-[#EDEDED]/[0.16]"
    : `bg-white border-[#171717]/[0.08] text-[#171717] hover:border-[#171717]/[0.16] ${elevated ? "shadow-[0_8px_24px_rgba(0,0,0,0.06)]" : "shadow-[0_1px_2px_rgba(0,0,0,0.04)]"}`;
  const secondary = dark ? "text-[#A1A1A6]" : "text-[#525252]";
  const muted = dark ? "text-[#85858B]" : "text-[#737373]";
  const hairline = dark ? "border-[#EDEDED]/[0.08]" : "border-[#171717]/[0.08]";
  const authorMeta = [item.authorRole, item.authorCompany].filter(Boolean).join(", ");
  const footerMeta = [sourceLabel(item.source), dateOverride ?? (showDates ? formatShortDate(item.createdAt) : "")].filter(Boolean).join(" · ");

  return (
    <article
      style={{ borderRadius: `${radius}px` }}
      className={`flex min-w-0 flex-col justify-between border p-6 transition-colors duration-150 ${surface} ${fixedWidth ? "w-[320px] shrink-0 sm:w-[360px]" : "w-full break-inside-avoid"}`}
    >
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-2">
          {showRatings ? <StarRating rating={item.rating} size={16} dark={dark} /> : <Quote size={16} strokeWidth={1.5} className={muted} />}
        </div>
        <div style={item.featured ? { borderLeftColor: accentColor } : undefined} className={item.featured ? "min-w-0 border-l-2 pl-4" : "min-w-0"}>
          <p className="text-[15px] leading-[1.6] whitespace-pre-line break-words [overflow-wrap:anywhere]">“{item.quote}”</p>
        </div>
        {item.mediaUrl && item.mediaType === "video" && (
          <div style={{ borderRadius: `${Math.max(4, radius - 4)}px` }} className={`mt-4 overflow-hidden border ${hairline}`}>
            {item.mediaUrl.startsWith("/api/uploads/") || /\.(mp4|webm|mov)(\?.*)?$/i.test(item.mediaUrl) ? (
              <video src={item.mediaUrl} controls preload="metadata" className="max-h-52 w-full bg-[#141415] object-cover" />
            ) : (
              <a
                href={item.mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between px-4 py-3 text-[13px] font-medium transition-colors duration-150 ${UI.focusTight} ${dark ? "bg-[#232325] text-[#EDEDED] hover:bg-[#2C2C30]" : "bg-[#F4F4F5] text-[#171717] hover:bg-[#E4E4E7]"}`}
              >
                <span className="inline-flex items-center gap-2"><Play size={16} strokeWidth={1.5} className={secondary} />Watch video clip</span>
                <ExternalLink size={16} strokeWidth={1.5} className={muted} />
              </a>
            )}
          </div>
        )}
        {item.mediaUrl && item.mediaType === "audio" && (
          <div style={{ borderRadius: `${Math.max(4, radius - 4)}px` }} className={`mt-4 border p-3 ${hairline} ${dark ? "bg-[#232325]" : "bg-[#F4F4F5]"}`}>
            <div className={`mb-2 flex items-center gap-2 text-[12px] ${muted}`}><Volume2 size={16} strokeWidth={1.5} />Voice note</div>
            <audio src={item.mediaUrl} controls className="h-8 w-full" preload="metadata" />
          </div>
        )}
      </div>

      <div className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 ${hairline}`}>
        <div className="flex min-w-0 items-center gap-3">
          <AuthorAvatar item={item} size={36} />
          <div className="min-w-0">
            <div title={item.authorName} className="truncate text-[14px] font-medium leading-[20px]">{item.authorName}</div>
            {(authorMeta || item.authorHandle) && (
              <div title={authorMeta || item.authorHandle} className={`truncate text-[13px] leading-[18px] ${secondary}`}>
                {authorMeta || item.authorHandle}
              </div>
            )}
          </div>
        </div>
        <div className="shrink-0 text-right">
          {item.sourceUrl ? (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-mono-code inline-flex items-center gap-1 whitespace-nowrap text-[12px] leading-[16px] tabular-nums transition-colors duration-150 ${UI.focusTight} ${muted} ${dark ? "hover:text-[#EDEDED]" : "hover:text-[#171717]"}`}
            >
              {footerMeta}
            </a>
          ) : (
            <span className={`font-mono-code whitespace-nowrap text-[12px] leading-[16px] tabular-nums ${muted}`}>{footerMeta}</span>
          )}
        </div>
      </div>
    </article>
  );
}

const ViralBadge = ({ dark }: { dark: boolean }) => (
  <div className="mt-6 flex justify-center">
    <a
      href="/"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 rounded-[6px] px-1 py-0.5 text-[12px] transition-colors duration-150 ${UI.focusTight} ${dark ? "text-[#85858B] hover:text-[#EDEDED]" : "text-[#737373] hover:text-[#171717]"}`}
    >
      <BrandMark size={16} dark={dark} />
      <span>Collected with r8</span>
    </a>
  </div>
);

export function WallOfLove({
  testimonials, layout, theme = "light", accentColor = "#1D4ED8", radius = 12,
  showRatings = true, showDates = true, showBadge = true, projectName = "r8", columns = 3,
}: {
  testimonials: Testimonial[]; layout: WidgetLayout; theme?: WidgetTheme; accentColor?: string;
  radius?: number; showRatings?: boolean; showDates?: boolean; showBadge?: boolean; projectName?: string; columns?: 2 | 3;
}) {
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const dark = theme === "dark";
  const safe = useMemo(() => testimonials.filter((t) => t.status === "approved"), [testimonials]);
  const avgRating = useMemo(
    () => (safe.length ? Number((safe.reduce((a, t) => a + t.rating, 0) / safe.length).toFixed(1)) : 0),
    [safe]
  );

  if (safe.length === 0) {
    return (
      <div style={{ borderRadius: `${radius}px` }} className={`border border-dashed p-10 text-center ${dark ? "border-[#EDEDED]/15 bg-[#19191B] text-[#85858B]" : "border-[#171717]/15 bg-white text-[#737373]"}`}>
        <p className="text-[14px] font-medium">No approved testimonials yet</p>
        <p className="mt-2 text-[13px]">Approve a quote in the dashboard to populate this Wall of Love</p>
      </div>
    );
  }

  if (layout === "badge") {
    return (
      <div className="flex flex-col items-center justify-center py-4">
        <div
          style={{ borderRadius: `${radius}px` }}
          className={`inline-flex max-w-full flex-wrap items-center gap-4 border px-5 py-3 ${dark ? "border-[#EDEDED]/[0.08] bg-[#19191B] text-[#EDEDED]" : "border-[#171717]/[0.08] bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"}`}
        >
          <div className="flex shrink-0 -space-x-2">
            {safe.slice(0, 4).map((item) => (
              <div key={item.id} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-medium ring-2 ${dark ? "ring-[#19191B]" : "ring-white"} ${toneForName(item.authorName)}`}>
                {getInitials(item.authorName)}
              </div>
            ))}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center gap-2">
              {showRatings && <StarRating rating={Math.round(avgRating)} size={16} dark={dark} />}
              <span className="font-mono-code text-[12px] font-medium tabular-nums">{avgRating.toFixed(1)} / 5</span>
            </div>
            <span className={`truncate text-[13px] tabular-nums ${dark ? "text-[#A1A1A6]" : "text-[#525252]"}`}>
              {pluralize(safe.length, "customer review")} for {projectName}
            </span>
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} />}
      </div>
    );
  }

  if (layout === "carousel") {
    const activeIndex = spotlightIndex % safe.length;
    const current = safe[activeIndex];
    const step = (d: number) => setSpotlightIndex((i) => (i + d + safe.length) % safe.length);
    const meta = [sourceLabel(current.source), showDates ? formatShortDate(current.createdAt) : ""].filter(Boolean).join(" · ");

    return (
      <div className="mx-auto max-w-3xl">
        <div style={{ borderRadius: `${radius}px` }} className={`border p-6 sm:p-10 ${dark ? "border-[#EDEDED]/[0.08] bg-[#19191B] text-[#EDEDED]" : "border-[#171717]/[0.08] bg-white text-[#171717] shadow-[0_8px_24px_rgba(0,0,0,0.06)]"}`}>
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {showRatings && <StarRating rating={current.rating} size={16} dark={dark} />}
              <span className={`font-mono-code truncate text-[12px] tabular-nums ${dark ? "text-[#85858B]" : "text-[#737373]"}`}>{meta}</span>
            </div>
            <span className={`font-mono-code shrink-0 text-[12px] tabular-nums ${dark ? "text-[#85858B]" : "text-[#737373]"}`}>
              {formatCount(activeIndex + 1)} / {formatCount(safe.length)}
            </span>
          </div>
          <blockquote
            style={current.featured ? { borderLeftColor: accentColor } : undefined}
            className={`min-h-[112px] text-[19px] font-normal leading-[1.45] break-words [overflow-wrap:anywhere] sm:text-[23px] ${current.featured ? "border-l-2 pl-5" : ""}`}
          >
            “{current.quote}”
          </blockquote>
          <div className={`mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${dark ? "border-[#EDEDED]/[0.08]" : "border-[#171717]/[0.08]"}`}>
            <div className="flex min-w-0 items-center gap-3">
              <AuthorAvatar item={current} size={40} />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium">{current.authorName}</div>
                <div className={`truncate text-[13px] ${dark ? "text-[#A1A1A6]" : "text-[#525252]"}`}>
                  {[current.authorRole, current.authorCompany].filter(Boolean).join(", ") || current.authorHandle}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={() => step(-1)} aria-label="Previous testimonial" className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] border transition-[transform,background-color] duration-150 active:scale-[0.98] ${UI.focusTight} ${dark ? "border-[#EDEDED]/[0.12] bg-[#232325] text-[#EDEDED] hover:bg-[#2C2C30]" : "border-[#171717]/[0.12] bg-[#FAFAFA] text-[#171717] hover:bg-[#F4F4F5]"}`}>
                <ArrowLeft size={16} strokeWidth={1.5} />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next testimonial" style={{ backgroundColor: accentColor }} className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-white transition-[transform,opacity] duration-150 hover:opacity-90 active:scale-[0.98] ${UI.focus}`}>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} />}
      </div>
    );
  }

  if (layout === "marquee") {
    return (
      <div className="w-full overflow-hidden">
        <div
          className="r8-marquee-wrap relative overflow-hidden py-1"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
            WebkitMaskImage: "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
          }}
        >
          <div className="r8-marquee-track gap-4 pr-4">
            {[...safe, ...safe].map((item, idx) => (
              <TestimonialCard key={`${item.id}-${idx}`} item={item} dark={dark} radius={radius} accentColor={accentColor} showRatings={showRatings} showDates={showDates} fixedWidth />
            ))}
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} />}
      </div>
    );
  }

  return (
    <div>
      <div className={columns === 2 ? "columns-1 gap-4 space-y-4 sm:columns-2" : "columns-1 gap-4 space-y-4 md:columns-2 lg:columns-3"}>
        {safe.map((item) => (
          <TestimonialCard key={item.id} item={item} dark={dark} radius={radius} accentColor={accentColor} showRatings={showRatings} showDates={showDates} />
        ))}
      </div>
      {showBadge && <ViralBadge dark={dark} />}
    </div>
  );
}
