"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  Code2,
  Copy,
  ExternalLink,
  GalleryHorizontalEnd,
  LayoutGrid,
  Moon,
  Quote,
  Sun,
} from "lucide-react";
import type { Testimonial, WidgetLayout, WidgetTheme } from "@/lib/types";
import { WallOfLove } from "./WallOfLove";

interface LandingInteractiveProps {
  testimonials: Testimonial[];
  projectSlug: string;
  projectName: string;
}

const LAYOUT_OPTIONS: {
  id: WidgetLayout;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: "masonry", label: "Masonry", icon: LayoutGrid },
  { id: "marquee", label: "Marquee", icon: GalleryHorizontalEnd },
  { id: "carousel", label: "Spotlight", icon: Quote },
  { id: "badge", label: "Compact badge", icon: Award },
];

export function LandingInteractive({
  testimonials,
  projectSlug,
  projectName,
}: LandingInteractiveProps) {
  const [layout, setLayout] = useState<WidgetLayout>("masonry");
  const [theme, setTheme] = useState<WidgetTheme>("light");
  const [copied, setCopied] = useState(false);

  const accent = "#1D4ED8";
  const snippet = `<script src="https://your-r8-host/widget.js" data-project="${projectSlug}" data-layout="${layout}" data-theme="${theme}" data-accent="${accent}" async></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback ignored in headless environments
    }
  };

  const dark = theme === "dark";

  return (
    <div className="space-y-4">
      {/* Quiet Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#171717]/[0.08] bg-white p-2">
        <div
          className="flex flex-wrap items-center gap-1"
          role="tablist"
          aria-label="Wall of Love layout"
        >
          {LAYOUT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = layout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLayout(opt.id)}
                className={`inline-flex h-9 items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  active
                    ? "bg-[#1D4ED8] text-white"
                    : "text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={1.5}
                  className={active ? "text-white" : "text-[#737373]"}
                />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pr-1">
          {/* Light / Dark Theme Toggle */}
          <div className="inline-flex items-center rounded-[8px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-1">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex h-7 items-center gap-2 rounded-[4px] px-3 text-[12px] font-medium transition-colors duration-150 ${
                theme === "light"
                  ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                  : "text-[#737373] hover:text-[#171717]"
              }`}
            >
              <Sun size={16} strokeWidth={1.5} />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex h-7 items-center gap-2 rounded-[4px] px-3 text-[12px] font-medium transition-colors duration-150 ${
                theme === "dark"
                  ? "bg-[#171717] text-white"
                  : "text-[#737373] hover:text-[#171717]"
              }`}
            >
              <Moon size={16} strokeWidth={1.5} />
              Dark
            </button>
          </div>

          <Link
            href={`/embed/${projectSlug}?layout=${layout}&theme=${theme}&accent=${encodeURIComponent(
              accent
            )}`}
            className="inline-flex h-9 items-center gap-2 rounded-[8px] px-3 text-[13px] font-medium text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
          >
            Standalone
            <ExternalLink size={16} strokeWidth={1.5} className="text-[#737373]" />
          </Link>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div
        className={`rounded-[16px] border p-6 transition-colors duration-200 sm:p-8 ${
          dark
            ? "border-[#EDEDED]/[0.08] bg-[#141415]"
            : "border-[#171717]/[0.08] bg-[#F4F4F5]"
        }`}
      >
        <WallOfLove
          testimonials={testimonials}
          layout={layout}
          theme={theme}
          accentColor={accent}
          radius={12}
          showRatings
          showDates
          showBadge
          projectName={projectName}
        />
      </div>

      {/* Clean 1-Line Embed Copy Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-[12px] border border-[#171717]/[0.08] bg-white px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <Code2 size={16} strokeWidth={1.5} className="shrink-0 text-[#737373]" />
          <code className="font-mono-code truncate text-[12px] text-[#525252]">
            {snippet}
          </code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-[#F4F4F5] px-4 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#E4E4E7] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          {copied ? (
            <Check size={16} strokeWidth={1.5} className="text-[#16A34A]" />
          ) : (
            <Copy size={16} strokeWidth={1.5} className="text-[#525252]" />
          )}
          {copied ? "Copied" : "Copy script"}
        </button>
      </div>
    </div>
  );
}
