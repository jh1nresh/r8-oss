"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Testimonial } from "@/lib/types";
import { StarRating } from "./StarRating";
import { AuthorAvatar, UI, formatCount, formatShortDate, pluralize, sourceLabel } from "./WallOfLove";

export function HeroGallery({
  testimonials, avgRating, totalApproved,
}: { testimonials: Testimonial[]; avgRating: number; totalApproved: number }) {
  const featured = testimonials.filter((t) => t.featured);
  const pool = featured.length >= 3 ? featured : testimonials;
  const [activeIdx, setActiveIdx] = useState(0);

  if (pool.length === 0) {
    return (
      <div className="rounded-[16px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-6 text-center">
        <p className="font-mono-code text-[12px] tabular-nums text-[#737373]">0 published quotes · — / 5 average</p>
        <p className="mt-3 text-[15px] font-medium">No approved quotes yet</p>
        <p className="mt-1 text-[13px] text-[#525252]">Share your collection link to gather your first customer words.</p>
        <Link href="/collect/demo" className={`${UI.btnPrimary} mt-4 h-9 px-4 text-[13px]`}>Open collection form</Link>
      </div>
    );
  }

  const current = pool[activeIdx % pool.length];
  const secondary = [pool[(activeIdx + 1) % pool.length], pool[(activeIdx + 2) % pool.length]].filter(
    (item, idx, arr) => item && item.id !== current.id && arr.indexOf(item) === idx
  );
  const step = (d: number) => setActiveIdx((i) => (i + d + pool.length) % pool.length);

  return (
    <div className="rounded-[16px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#737373]">
          <span className="font-mono-code tabular-nums">{pluralize(totalApproved, "published quote")}</span>
          <span className="text-[#171717]/20">·</span>
          <span className="font-mono-code tabular-nums">{avgRating > 0 ? `${avgRating.toFixed(1)} / 5 average` : "— / 5 average"}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono-code min-w-[3.5rem] text-right text-[12px] tabular-nums text-[#737373]">
            {formatCount((activeIdx % pool.length) + 1)} / {formatCount(pool.length)}
          </span>
          <button type="button" onClick={() => step(-1)} aria-label="Previous featured quote" className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#171717]/[0.08] bg-white text-[#525252] transition-[transform,color] duration-150 hover:text-[#171717] active:scale-[0.98] ${UI.focusTight}`}><ArrowLeft size={16} strokeWidth={1.5} /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next featured quote" className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#171717]/[0.08] bg-white text-[#525252] transition-[transform,color] duration-150 hover:text-[#171717] active:scale-[0.98] ${UI.focusTight}`}><ArrowRight size={16} strokeWidth={1.5} /></button>
        </div>
      </div>

      <article className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <StarRating rating={current.rating} size={16} />
          <span className="font-mono-code truncate text-[12px] tabular-nums text-[#737373]">{sourceLabel(current.source)} · {formatShortDate(current.createdAt)}</span>
        </div>
        <blockquote className="min-h-[104px] line-clamp-4 border-l-2 border-[#1D4ED8] pl-4 text-[16px] leading-[1.6] break-words [overflow-wrap:anywhere]">“{current.quote}”</blockquote>
        <div className="mt-5 flex items-center gap-3 border-t border-[#171717]/[0.08] pt-4">
          <AuthorAvatar item={current} size={40} />
          <div className="min-w-0">
            <div className="truncate text-[14px] font-medium">{current.authorName}</div>
            {(current.authorRole || current.authorCompany) && (
              <div className="truncate text-[13px] text-[#525252]">{[current.authorRole, current.authorCompany].filter(Boolean).join(", ")}</div>
            )}
          </div>
        </div>
      </article>

      {secondary.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {secondary.map((item) => {
            const targetIdx = pool.findIndex((p) => p.id === item.id);
            return (
              <button key={item.id} type="button" onClick={() => targetIdx >= 0 && setActiveIdx(targetIdx)}
                className={`flex min-h-[144px] min-w-0 flex-col justify-between rounded-[12px] border border-[#171717]/[0.08] bg-white p-5 text-left transition-[transform,border-color] duration-150 hover:border-[#171717]/20 active:scale-[0.98] ${UI.focusTight}`}>
                <p className="line-clamp-3 text-[14px] leading-[1.55] text-[#525252] break-words [overflow-wrap:anywhere]">“{item.quote}”</p>
                <div className="mt-4 flex w-full items-center justify-between gap-2 border-t border-[#171717]/[0.06] pt-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <AuthorAvatar item={item} size={32} />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[#171717]">{item.authorName}</div>
                      {(item.authorCompany || item.authorRole) && (
                        <div className="truncate text-[12px] text-[#737373]">{item.authorCompany || item.authorRole}</div>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-code shrink-0 text-[12px] text-[#737373]">{sourceLabel(item.source)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
