"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Testimonial } from "@/lib/types";
import { StarRating } from "./StarRating";
import { AuthorAvatar, formatShortDate, sourceLabel } from "./WallOfLove";

interface HeroGalleryProps {
  testimonials: Testimonial[];
  avgRating: number;
  totalApproved: number;
}

export function HeroGallery({
  testimonials,
  avgRating,
  totalApproved,
}: HeroGalleryProps) {
  const featured = testimonials.filter((t) => t.featured);
  const pool = featured.length >= 3 ? featured : testimonials;
  const [activeIdx, setActiveIdx] = useState(0);

  if (pool.length === 0) return null;

  const current = pool[activeIdx % pool.length];
  const secondary = [
    pool[(activeIdx + 1) % pool.length],
    pool[(activeIdx + 2) % pool.length],
  ].filter((item, idx, arr) => item && item.id !== current.id && arr.indexOf(item) === idx);

  const stepPrev = () => setActiveIdx((i) => (i - 1 + pool.length) % pool.length);
  const stepNext = () => setActiveIdx((i) => (i + 1) % pool.length);

  return (
    <div className="rounded-[16px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-4 sm:p-5">
      {/* Gallery Header Bar */}
      <div className="mb-4 flex items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-3 text-[12px] text-[#737373]">
          <span className="font-mono-code tabular-nums">
            {totalApproved} published quotes
          </span>
          <span className="text-[#171717]/20">·</span>
          <span className="font-mono-code tabular-nums">
            {avgRating.toFixed(1)} / 5 average
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono-code text-[12px] text-[#737373] tabular-nums">
            {(activeIdx % pool.length) + 1} / {pool.length}
          </span>
          <button
            type="button"
            onClick={stepPrev}
            aria-label="Previous featured quote"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#171717]/[0.08] bg-white text-[#525252] transition-colors duration-150 hover:text-[#171717] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={stepNext}
            aria-label="Next featured quote"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#171717]/[0.08] bg-white text-[#525252] transition-colors duration-150 hover:text-[#171717] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ArrowRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Primary Featured Spotlight Frame */}
      <article className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <StarRating rating={current.rating} size={16} />
          <span className="font-mono-code text-[12px] text-[#737373] tabular-nums">
            {sourceLabel(current.source)} · {formatShortDate(current.createdAt)}
          </span>
        </div>

        <blockquote className="border-l-2 border-[#1D4ED8] pl-4 text-[16px] leading-[1.6] text-[#171717]">
          “{current.quote}”
        </blockquote>

        <div className="mt-5 flex items-center gap-3 border-t border-[#171717]/[0.08] pt-4">
          <AuthorAvatar item={current} size={40} />
          <div className="min-w-0">
            <div className="truncate text-[14px] font-medium text-[#171717]">
              {current.authorName}
            </div>
            <div className="truncate text-[13px] text-[#525252]">
              {[current.authorRole, current.authorCompany].filter(Boolean).join(", ")}
            </div>
          </div>
        </div>
      </article>

      {/* Secondary Live Wall Preview Strip */}
      {secondary.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {secondary.map((item) => {
            const targetIdx = pool.findIndex((p) => p.id === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => targetIdx >= 0 && setActiveIdx(targetIdx)}
                className="flex flex-col justify-between rounded-[12px] border border-[#171717]/[0.08] bg-white p-5 text-left transition-colors duration-150 hover:border-[#171717]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <p className="line-clamp-3 text-[14px] leading-[1.55] text-[#525252]">
                  “{item.quote}”
                </p>
                <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[#171717]/[0.06]">
                  <div className="flex min-w-0 items-center gap-2">
                    <AuthorAvatar item={item} size={32} />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[#171717]">
                        {item.authorName}
                      </div>
                      <div className="truncate text-[12px] text-[#737373]">
                        {item.authorCompany || item.authorRole}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-code shrink-0 text-[12px] text-[#737373]">
                    {sourceLabel(item.source)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
