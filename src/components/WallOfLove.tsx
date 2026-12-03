"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Play,
  Quote,
  Volume2,
} from "lucide-react";
import type { Testimonial, TestimonialSource, WidgetLayout, WidgetTheme } from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { StarRating } from "./StarRating";

interface WallOfLoveProps {
  testimonials: Testimonial[];
  layout: WidgetLayout;
  theme?: WidgetTheme;
  accentColor?: string;
  radius?: number;
  showRatings?: boolean;
  showDates?: boolean;
  showBadge?: boolean;
  projectName?: string;
  columns?: 2 | 3;
}

// Rich warm editorial portrait swatches — carrying the only color in the gallery
export const AVATAR_TONES = [
  "bg-[#C26243] text-[#FAFAFA]",
  "bg-[#3B6E5C] text-[#FAFAFA]",
  "bg-[#9A6B32] text-[#FAFAFA]",
  "bg-[#4A5D7E] text-[#FAFAFA]",
  "bg-[#7D4E57] text-[#FAFAFA]",
  "bg-[#5A6B47] text-[#FAFAFA]",
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function toneForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function sourceLabel(source: TestimonialSource): string {
  switch (source) {
    case "x":
      return "X";
    case "linkedin":
      return "LinkedIn";
    case "producthunt":
      return "Product Hunt";
    case "form":
      return "Direct";
    case "manual":
      return "Customer";
  }
}

export function AuthorAvatar({
  item,
  size = 36,
}: {
  item: Pick<Testimonial, "authorName" | "authorAvatarUrl">;
  size?: 32 | 36 | 40;
}) {
  const dimClass =
    size === 40 ? "h-10 w-10 text-[13px]" : size === 32 ? "h-8 w-8 text-[12px]" : "h-9 w-9 text-[12px]";

  if (item.authorAvatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.authorAvatarUrl}
        alt={item.authorName}
        className={`${dimClass} shrink-0 rounded-full object-cover ring-1 ring-[#171717]/[0.08]`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`flex ${dimClass} shrink-0 items-center justify-center rounded-full font-medium ${toneForName(
        item.authorName
      )}`}
      aria-hidden="true"
    >
      {getInitials(item.authorName)}
    </div>
  );
}

function TestimonialCard({
  item,
  dark,
  radius,
  accentColor,
  showRatings,
  showDates,
  fixedWidth = false,
}: {
  item: Testimonial;
  dark: boolean;
  radius: number;
  accentColor: string;
  showRatings: boolean;
  showDates: boolean;
  fixedWidth?: boolean;
}) {
  const cardSurface = dark
    ? "bg-[#19191B] border-[#EDEDED]/[0.08] text-[#EDEDED] hover:border-[#EDEDED]/[0.16]"
    : "bg-white border-[#171717]/[0.08] text-[#171717] hover:border-[#171717]/[0.16] shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

  const secondaryText = dark ? "text-[#A1A1A6]" : "text-[#525252]";
  const mutedText = dark ? "text-[#85858B]" : "text-[#737373]";
  const quoteText = dark ? "text-[#EDEDED]" : "text-[#171717]";
  const hairline = dark ? "border-[#EDEDED]/[0.08]" : "border-[#171717]/[0.08]";

  const authorMeta = [item.authorRole, item.authorCompany].filter(Boolean).join(", ");
  const dateText = showDates ? formatShortDate(item.createdAt) : "";
  const footerMeta = [sourceLabel(item.source), dateText].filter(Boolean).join(" · ");

  return (
    <article
      style={{ borderRadius: `${radius}px` }}
      className={`flex flex-col justify-between border p-6 transition-colors duration-150 ${cardSurface} ${
        fixedWidth ? "w-[336px] shrink-0 sm:w-[360px]" : "w-full break-inside-avoid"
      }`}
    >
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          {showRatings ? (
            <StarRating rating={item.rating} size={16} dark={dark} />
          ) : (
            <Quote size={16} strokeWidth={1.5} className={mutedText} />
          )}
        </div>

        <div
          style={item.featured ? { borderLeftColor: accentColor } : undefined}
          className={item.featured ? "border-l-2 pl-4" : ""}
        >
          <p className={`text-[15px] leading-[1.6] whitespace-pre-line ${quoteText}`}>
            “{item.quote}”
          </p>
        </div>

        {item.mediaUrl && item.mediaType === "video" && (
          <div
            style={{ borderRadius: `${Math.max(4, radius - 4)}px` }}
            className={`mt-4 overflow-hidden border ${hairline}`}
          >
            {item.mediaUrl.startsWith("/api/uploads/") ||
            /\.(mp4|webm|mov)(\?.*)?$/i.test(item.mediaUrl) ? (
              <video
                src={item.mediaUrl}
                controls
                preload="metadata"
                className="max-h-52 w-full bg-[#141415] object-cover"
              />
            ) : (
              <a
                href={item.mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between px-4 py-3 text-[13px] font-medium transition-colors duration-150 ${
                  dark
                    ? "bg-[#232325] text-[#EDEDED] hover:bg-[#2C2C30]"
                    : "bg-[#F4F4F5] text-[#171717] hover:bg-[#E4E4E7]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Play size={16} strokeWidth={1.5} className={secondaryText} />
                  Watch video clip
                </span>
                <ExternalLink size={16} strokeWidth={1.5} className={mutedText} />
              </a>
            )}
          </div>
        )}

        {item.mediaUrl && item.mediaType === "audio" && (
          <div
            style={{ borderRadius: `${Math.max(4, radius - 4)}px` }}
            className={`mt-4 border p-3 ${hairline} ${
              dark ? "bg-[#232325]" : "bg-[#F4F4F5]"
            }`}
          >
            <div className={`mb-2 flex items-center gap-2 text-[12px] ${mutedText}`}>
              <Volume2 size={16} strokeWidth={1.5} />
              Voice note
            </div>
            <audio src={item.mediaUrl} controls className="h-8 w-full" preload="metadata" />
          </div>
        )}
      </div>

      <div className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 ${hairline}`}>
        <div className="flex min-w-0 items-center gap-3">
          <AuthorAvatar item={item} size={36} />
          <div className="min-w-0">
            <div className="truncate text-[14px] font-medium leading-[20px]">
              {item.authorName}
            </div>
            <div className={`truncate text-[13px] leading-[18px] ${secondaryText}`}>
              {authorMeta || item.authorHandle || "Customer"}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {item.sourceUrl ? (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-mono-code inline-flex items-center gap-1 text-[12px] leading-[16px] tabular-nums transition-colors duration-150 ${mutedText} ${
                dark ? "hover:text-[#EDEDED]" : "hover:text-[#171717]"
              }`}
            >
              {footerMeta}
            </a>
          ) : (
            <span
              className={`font-mono-code text-[12px] leading-[16px] tabular-nums ${mutedText}`}
            >
              {footerMeta}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function ViralBadge({ dark }: { dark: boolean }) {
  return (
    <div className="mt-6 flex justify-center">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-2 text-[12px] transition-colors duration-150 ${
          dark
            ? "text-[#85858B] hover:text-[#EDEDED]"
            : "text-[#737373] hover:text-[#171717]"
        }`}
      >
        <BrandMark size={16} dark={dark} />
        <span>Collected with r8</span>
      </a>
    </div>
  );
}

export function WallOfLove({
  testimonials,
  layout,
  theme = "light",
  accentColor = "#1D4ED8",
  radius = 12,
  showRatings = true,
  showDates = true,
  showBadge = true,
  projectName = "r8",
  columns = 3,
}: WallOfLoveProps) {
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const dark = theme === "dark";

  const safeTestimonials = useMemo(
    () => testimonials.filter((t) => t.status === "approved"),
    [testimonials]
  );

  const avgRating = useMemo(() => {
    if (safeTestimonials.length === 0) return 5.0;
    const sum = safeTestimonials.reduce((acc, t) => acc + t.rating, 0);
    return Number((sum / safeTestimonials.length).toFixed(1));
  }, [safeTestimonials]);

  if (safeTestimonials.length === 0) {
    return (
      <div
        style={{ borderRadius: `${radius}px` }}
        className={`border border-dashed p-12 text-center ${
          dark
            ? "border-[#EDEDED]/15 bg-[#19191B] text-[#85858B]"
            : "border-[#171717]/15 bg-white text-[#737373]"
        }`}
      >
        <p className="text-[14px] font-medium">No approved testimonials yet</p>
        <p className="mt-2 text-[13px]">
          Approve a quote in the dashboard to populate this Wall of Love
        </p>
      </div>
    );
  }

  // 1. Compact Social Proof Badge
  if (layout === "badge") {
    const previewAvatars = safeTestimonials.slice(0, 4);
    return (
      <div className="flex flex-col items-center justify-center py-4">
        <div
          style={{ borderRadius: `${radius}px` }}
          className={`inline-flex flex-wrap items-center gap-4 border px-5 py-3 ${
            dark
              ? "border-[#EDEDED]/[0.08] bg-[#19191B] text-[#EDEDED]"
              : "border-[#171717]/[0.08] bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          }`}
        >
          <div className="flex -space-x-2">
            {previewAvatars.map((item) => (
              <div
                key={item.id}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-medium ring-2 ${
                  dark ? "ring-[#19191B]" : "ring-white"
                } ${toneForName(item.authorName)}`}
              >
                {getInitials(item.authorName)}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              {showRatings && (
                <StarRating rating={Math.round(avgRating)} size={16} dark={dark} />
              )}
              <span className="font-mono-code text-[12px] font-medium tabular-nums">
                {avgRating.toFixed(1)} / 5
              </span>
            </div>
            <span
              className={`text-[13px] tabular-nums ${
                dark ? "text-[#A1A1A6]" : "text-[#525252]"
              }`}
            >
              {safeTestimonials.length} customer reviews for {projectName}
            </span>
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} />}
      </div>
    );
  }

  // 2. Single Spotlight Switcher
  if (layout === "carousel") {
    const activeIndex = spotlightIndex % safeTestimonials.length;
    const current = safeTestimonials[activeIndex];
    const prev = () =>
      setSpotlightIndex(
        (i) => (i - 1 + safeTestimonials.length) % safeTestimonials.length
      );
    const next = () =>
      setSpotlightIndex((i) => (i + 1) % safeTestimonials.length);

    const metaParts = [
      sourceLabel(current.source),
      showDates ? formatShortDate(current.createdAt) : "",
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <div className="mx-auto max-w-3xl">
        <div
          style={{ borderRadius: `${radius}px` }}
          className={`border p-6 sm:p-10 ${
            dark
              ? "border-[#EDEDED]/[0.08] bg-[#19191B] text-[#EDEDED]"
              : "border-[#171717]/[0.08] bg-white text-[#171717] shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          }`}
        >
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {showRatings && (
                <StarRating rating={current.rating} size={16} dark={dark} />
              )}
              <span
                className={`font-mono-code text-[12px] ${
                  dark ? "text-[#85858B]" : "text-[#737373]"
                }`}
              >
                {metaParts}
              </span>
            </div>
            <span
              className={`font-mono-code text-[12px] tabular-nums ${
                dark ? "text-[#85858B]" : "text-[#737373]"
              }`}
            >
              {activeIndex + 1} / {safeTestimonials.length}
            </span>
          </div>

          <blockquote
            style={current.featured ? { borderLeftColor: accentColor } : undefined}
            className={`text-[20px] font-normal leading-[1.45] sm:text-[24px] ${
              current.featured ? "border-l-2 pl-5" : ""
            }`}
          >
            “{current.quote}”
          </blockquote>

          <div
            className={`mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${
              dark ? "border-[#EDEDED]/[0.08]" : "border-[#171717]/[0.08]"
            }`}
          >
            <div className="flex items-center gap-3">
              <AuthorAvatar item={current} size={40} />
              <div>
                <div className="text-[14px] font-medium">{current.authorName}</div>
                <div
                  className={`text-[13px] ${
                    dark ? "text-[#A1A1A6]" : "text-[#525252]"
                  }`}
                >
                  {[current.authorRole, current.authorCompany]
                    .filter(Boolean)
                    .join(", ") || current.authorHandle}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous testimonial"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] border transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  dark
                    ? "border-[#EDEDED]/[0.12] bg-[#232325] text-[#EDEDED] hover:bg-[#2C2C30]"
                    : "border-[#171717]/[0.12] bg-[#FAFAFA] text-[#171717] hover:bg-[#F4F4F5]"
                }`}
              >
                <ArrowLeft size={16} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next testimonial"
                style={{ backgroundColor: accentColor }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} />}
      </div>
    );
  }

  // 3. Infinite Horizontal Marquee
  if (layout === "marquee") {
    const doubled = [...safeTestimonials, ...safeTestimonials];
    return (
      <div className="w-full overflow-hidden">
        <div
          className="r8-marquee-wrap relative overflow-hidden py-1"
          style={{
            maskImage:
              "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
          }}
        >
          <div className="r8-marquee-track gap-4">
            {doubled.map((item, index) => (
              <TestimonialCard
                key={`${item.id}-${index}`}
                item={item}
                dark={dark}
                radius={radius}
                accentColor={accentColor}
                showRatings={showRatings}
                showDates={showDates}
                fixedWidth
              />
            ))}
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} />}
      </div>
    );
  }

  // 4. Default: Editorial Masonry Grid
  const columnClasses =
    columns === 2
      ? "columns-1 gap-4 space-y-4 sm:columns-2"
      : "columns-1 gap-4 space-y-4 md:columns-2 lg:columns-3";

  return (
    <div>
      <div className={columnClasses}>
        {safeTestimonials.map((item) => (
          <TestimonialCard
            key={item.id}
            item={item}
            dark={dark}
            radius={radius}
            accentColor={accentColor}
            showRatings={showRatings}
            showDates={showDates}
          />
        ))}
      </div>
      {showBadge && <ViralBadge dark={dark} />}
    </div>
  );
}
