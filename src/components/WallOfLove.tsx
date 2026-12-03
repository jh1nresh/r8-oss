"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Play,
  Quote,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { Testimonial, TestimonialSource, WidgetLayout, WidgetTheme } from "@/lib/types";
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

const AVATAR_TONES = [
  "bg-[#FDECE8] text-[#B8321A]",
  "bg-[#E6F4F1] text-[#0F766E]",
  "bg-[#EEF2FF] text-[#3730A3]",
  "bg-[#FEF3C7] text-[#92400E]",
  "bg-[#F3E8FF] text-[#6B21A8]",
  "bg-[#E0F2FE] text-[#0369A1]",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toneForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function SourcePill({
  source,
  dark,
}: {
  source: TestimonialSource;
  dark: boolean;
}) {
  const styles = dark
    ? "bg-white/[0.06] text-[#B8B4AC] border-white/[0.08]"
    : "bg-[#F4F2ED] text-[#5C5852] border-[#141210]/[0.07]";

  const labels: Record<TestimonialSource, string> = {
    x: "X",
    linkedin: "LinkedIn",
    producthunt: "Product Hunt",
    form: "Verified",
    manual: "Customer",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-tight ${styles}`}
    >
      {source === "x" && <span className="font-bold">𝕏</span>}
      {source === "linkedin" && <span className="font-bold text-[#0A66C2]">in</span>}
      {source === "producthunt" && (
        <span className="font-bold text-[#DA552F]">P</span>
      )}
      {source === "form" && (
        <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
      )}
      {source !== "x" && <span>{labels[source]}</span>}
    </span>
  );
}

function AuthorAvatar({ item }: { item: Testimonial }) {
  if (item.authorAvatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.authorAvatarUrl}
        alt={item.authorName}
        className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-black/10"
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold tracking-tight ${toneForName(item.authorName)}`}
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
    ? "bg-[#141417] border-white/[0.08] text-[#F5F3EE] hover:border-white/[0.16]"
    : "bg-white border-[#141210]/[0.08] text-[#141210] hover:border-[#141210]/[0.16] shadow-[0_1px_2px_rgba(20,18,16,0.03),0_8px_24px_rgba(20,18,16,0.03)]";

  const mutedText = dark ? "text-[#9A968E]" : "text-[#6A655D]";
  const quoteText = dark ? "text-[#E9E6DF]" : "text-[#26231F]";

  return (
    <article
      style={{ borderRadius: `${radius}px` }}
      className={`group flex flex-col justify-between border p-5 transition-all duration-200 ${cardSurface} ${
        fixedWidth ? "w-[330px] shrink-0 sm:w-[360px]" : "w-full break-inside-avoid"
      }`}
    >
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {showRatings ? (
              <StarRating rating={item.rating} size={14} />
            ) : (
              <Quote size={16} style={{ color: accentColor }} />
            )}
            {item.featured && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: `${accentColor}18`,
                  color: accentColor,
                }}
              >
                <Sparkles size={10} />
                Featured
              </span>
            )}
          </div>
          <SourcePill source={item.source} dark={dark} />
        </div>

        <p className={`text-[14.5px] leading-[1.65] whitespace-pre-line ${quoteText}`}>
          “{item.quote}”
        </p>

        {item.mediaUrl && item.mediaType === "video" && (
          <div className="mt-3.5 overflow-hidden rounded-xl border border-black/10 bg-black/5">
            {item.mediaUrl.startsWith("/api/uploads/") ||
            /\.(mp4|webm|mov)(\?.*)?$/i.test(item.mediaUrl) ? (
              <video
                src={item.mediaUrl}
                controls
                preload="metadata"
                className="max-h-52 w-full bg-black object-cover"
              />
            ) : (
              <a
                href={item.mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between px-3.5 py-2.5 text-xs font-medium transition-colors ${
                  dark ? "bg-white/5 hover:bg-white/10" : "bg-[#F7F5F0] hover:bg-[#EFECE4]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Play size={13} style={{ color: accentColor }} />
                  Watch customer video clip
                </span>
                <ExternalLink size={12} className={mutedText} />
              </a>
            )}
          </div>
        )}

        {item.mediaUrl && item.mediaType === "audio" && (
          <div className="mt-3.5 rounded-xl border border-black/10 bg-black/5 p-2.5">
            <div className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-medium ${mutedText}`}>
              <Volume2 size={12} style={{ color: accentColor }} />
              Voice note
            </div>
            <audio src={item.mediaUrl} controls className="h-8 w-full" preload="metadata" />
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-current/[0.06] pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <AuthorAvatar item={item} />
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-semibold tracking-tight">
              {item.authorName}
            </div>
            <div className={`truncate text-xs ${mutedText}`}>
              {[item.authorRole, item.authorCompany].filter(Boolean).join(" · ") ||
                item.authorHandle ||
                "Verified customer"}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {showDates && (
            <time
              dateTime={item.createdAt}
              className={`font-mono-code text-[11px] ${mutedText}`}
            >
              {formatDate(item.createdAt)}
            </time>
          )}
          {item.sourceUrl && (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 text-[11px] transition-colors hover:underline ${mutedText}`}
            >
              Source
              <ExternalLink size={10} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function ViralBadge({ dark, accentColor }: { dark: boolean; accentColor: string }) {
  return (
    <div className="mt-5 flex justify-center">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-opacity hover:opacity-100 opacity-85 ${
          dark
            ? "border-white/10 bg-white/[0.04] text-[#A8A49C]"
            : "border-[#141210]/10 bg-white text-[#5C5852]"
        }`}
      >
        <span
          className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] font-mono-code text-[9px] font-bold text-white"
          style={{ backgroundColor: accentColor }}
        >
          r8
        </span>
        <span>Collected with r8</span>
      </a>
    </div>
  );
}

export function WallOfLove({
  testimonials,
  layout,
  theme = "light",
  accentColor = "#E5482E",
  radius = 16,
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
        className={`rounded-2xl border border-dashed p-10 text-center ${
          dark
            ? "border-white/15 bg-[#141417] text-[#9A968E]"
            : "border-[#141210]/15 bg-white text-[#6A655D]"
        }`}
      >
        <p className="text-sm font-medium">No approved testimonials yet.</p>
        <p className="mt-1 text-xs opacity-75">
          Approve your first quote in the dashboard to populate this Wall of Love.
        </p>
      </div>
    );
  }

  // 1. Minimal Compact Social Proof Pill
  if (layout === "badge") {
    const previewAvatars = safeTestimonials.slice(0, 4);
    return (
      <div className="flex flex-col items-center justify-center py-2">
        <div
          style={{ borderRadius: `${Math.min(radius + 20, 999)}px` }}
          className={`inline-flex flex-wrap items-center gap-3.5 border px-4 py-2.5 shadow-sm ${
            dark
              ? "border-white/10 bg-[#141417] text-[#F5F3EE]"
              : "border-[#141210]/10 bg-white text-[#141210]"
          }`}
        >
          <div className="flex -space-x-2">
            {previewAvatars.map((item) => (
              <div
                key={item.id}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ${
                  dark ? "ring-[#141417]" : "ring-white"
                } ${toneForName(item.authorName)}`}
              >
                {getInitials(item.authorName)}
              </div>
            ))}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              {showRatings && <StarRating rating={Math.round(avgRating)} size={13} />}
              <span className="font-mono-code text-xs font-semibold">
                {avgRating.toFixed(1)}/5
              </span>
            </div>
            <span
              className={`text-xs ${dark ? "text-[#A8A49C]" : "text-[#5C5852]"}`}
            >
              Loved by <strong className="font-semibold">{safeTestimonials.length}</strong>{" "}
              verified {projectName} customers
            </span>
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} accentColor={accentColor} />}
      </div>
    );
  }

  // 2. Single Spotlight Carousel
  if (layout === "carousel") {
    const activeIndex = spotlightIndex % safeTestimonials.length;
    const current = safeTestimonials[activeIndex];
    const prev = () =>
      setSpotlightIndex(
        (i) => (i - 1 + safeTestimonials.length) % safeTestimonials.length
      );
    const next = () =>
      setSpotlightIndex((i) => (i + 1) % safeTestimonials.length);

    return (
      <div className="mx-auto max-w-3xl">
        <div
          style={{ borderRadius: `${radius}px` }}
          className={`relative overflow-hidden border p-7 sm:p-10 ${
            dark
              ? "border-white/10 bg-[#141417] text-[#F5F3EE]"
              : "border-[#141210]/10 bg-white text-[#141210] shadow-[0_8px_32px_rgba(20,18,16,0.05)]"
          }`}
        >
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {showRatings && <StarRating rating={current.rating} size={16} />}
              <SourcePill source={current.source} dark={dark} />
            </div>
            <span
              className={`font-mono-code text-xs ${
                dark ? "text-[#8E8A82]" : "text-[#7A746B]"
              }`}
            >
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(safeTestimonials.length).padStart(2, "0")}
            </span>
          </div>

          <blockquote className="font-display text-2xl leading-[1.35] tracking-tight sm:text-[32px]">
            “{current.quote}”
          </blockquote>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-current/[0.08] pt-6">
            <div className="flex items-center gap-3">
              <AuthorAvatar item={current} />
              <div>
                <div className="text-sm font-semibold">{current.authorName}</div>
                <div
                  className={`text-xs ${dark ? "text-[#9A968E]" : "text-[#6A655D]"}`}
                >
                  {[current.authorRole, current.authorCompany]
                    .filter(Boolean)
                    .join(" · ") || current.authorHandle}
                  {showDates ? ` · ${formatDate(current.createdAt)}` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous testimonial"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  dark
                    ? "border-white/15 hover:bg-white/10"
                    : "border-[#141210]/12 hover:bg-[#F4F2ED]"
                }`}
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next testimonial"
                style={{ backgroundColor: accentColor }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-opacity hover:opacity-90"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-1.5">
            {safeTestimonials.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show testimonial ${idx + 1}`}
                onClick={() => setSpotlightIndex(idx)}
                style={{
                  backgroundColor: idx === activeIndex ? accentColor : undefined,
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex
                    ? "w-6"
                    : dark
                    ? "w-1.5 bg-white/20 hover:bg-white/40"
                    : "w-1.5 bg-[#141210]/15 hover:bg-[#141210]/30"
                }`}
              />
            ))}
          </div>
        </div>
        {showBadge && <ViralBadge dark={dark} accentColor={accentColor} />}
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
        {showBadge && <ViralBadge dark={dark} accentColor={accentColor} />}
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
      {showBadge && <ViralBadge dark={dark} accentColor={accentColor} />}
    </div>
  );
}
