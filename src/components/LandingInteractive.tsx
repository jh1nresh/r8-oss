"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  GalleryHorizontalEnd,
  LayoutGrid,
  Moon,
  Sparkles,
  Sun,
  Tag,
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
  { id: "masonry", label: "Masonry Wall", icon: LayoutGrid },
  { id: "marquee", label: "Infinite Marquee", icon: GalleryHorizontalEnd },
  { id: "carousel", label: "Single Spotlight", icon: Sparkles },
  { id: "badge", label: "Minimal Badge", icon: Tag },
];

const ACCENT_PRESETS = [
  { name: "Vermilion", hex: "#E5482E" },
  { name: "Pine", hex: "#0F766E" },
  { name: "Cobalt", hex: "#2563EB" },
  { name: "Obsidian", hex: "#141210" },
];

export function LandingInteractive({
  testimonials,
  projectSlug,
  projectName,
}: LandingInteractiveProps) {
  const [layout, setLayout] = useState<WidgetLayout>("masonry");
  const [theme, setTheme] = useState<WidgetTheme>("light");
  const [accent, setAccent] = useState<string>("#E5482E");
  const [copied, setCopied] = useState(false);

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
    <div className="space-y-5">
      {/* Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#141210]/[0.09] bg-white p-2.5 shadow-[0_1px_2px_rgba(20,18,16,0.03)]">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Wall of Love layout">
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
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#141210] text-[#FAF9F6] shadow-sm"
                    : "text-[#5C5852] hover:bg-[#F4F2ED] hover:text-[#141210]"
                }`}
              >
                <Icon size={14} />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pr-1">
          {/* Accent Swatches */}
          <div className="flex items-center gap-1.5 rounded-xl border border-[#141210]/[0.08] bg-[#FAF9F6] px-2 py-1.5">
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                aria-label={`Set accent ${preset.name}`}
                onClick={() => setAccent(preset.hex)}
                style={{ backgroundColor: preset.hex }}
                className={`h-4 w-4 rounded-full transition-transform ${
                  accent === preset.hex
                    ? "scale-110 ring-2 ring-[#141210] ring-offset-2"
                    : "opacity-75 hover:opacity-100"
                }`}
              />
            ))}
          </div>

          {/* Theme Toggle */}
          <div className="inline-flex items-center rounded-xl border border-[#141210]/[0.08] bg-[#FAF9F6] p-0.5">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                theme === "light"
                  ? "bg-white text-[#141210] shadow-xs"
                  : "text-[#6A655D] hover:text-[#141210]"
              }`}
            >
              <Sun size={12} />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                theme === "dark"
                  ? "bg-[#141210] text-white shadow-xs"
                  : "text-[#6A655D] hover:text-[#141210]"
              }`}
            >
              <Moon size={12} />
              Dark
            </button>
          </div>

          <Link
            href={`/embed/${projectSlug}?layout=${layout}&theme=${theme}&accent=${encodeURIComponent(accent)}`}
            className="inline-flex items-center gap-1 rounded-xl border border-[#141210]/10 px-3 py-1.5 text-xs font-medium text-[#5C5852] transition-colors hover:bg-[#F4F2ED] hover:text-[#141210]"
          >
            Standalone
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div
        className={`rounded-[26px] border p-5 transition-colors duration-300 sm:p-8 ${
          dark
            ? "border-white/10 bg-[#0B0B0D]"
            : "border-[#141210]/[0.08] bg-[#F4F1EA]/70"
        }`}
      >
        <WallOfLove
          testimonials={testimonials}
          layout={layout}
          theme={theme}
          accentColor={accent}
          radius={16}
          showRatings
          showDates
          showBadge
          projectName={projectName}
        />
      </div>

      {/* 1-Line Embed Snippet Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[#141210]/10 bg-[#141210] px-4 py-3 text-[#FAF9F6] sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-mono-code text-[11px] font-medium text-[#FDBA74]">
            <Code2 size={12} />
            1-line embed
          </span>
          <code className="font-mono-code truncate text-xs text-[#E5E2DC]">
            {snippet}
          </code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#F4F2ED]"
        >
          {copied ? <Check size={13} className="text-[#15803D]" /> : <Copy size={13} />}
          {copied ? "Copied snippet" : "Copy embed"}
        </button>
      </div>
    </div>
  );
}
