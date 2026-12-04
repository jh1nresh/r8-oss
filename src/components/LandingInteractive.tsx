"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Code2, Copy, ExternalLink } from "lucide-react";
import type { Testimonial, WidgetLayout, WidgetTheme } from "@/lib/types";
import { LAYOUT_OPTIONS, ThemeToggle, UI, WallOfLove } from "./WallOfLove";

interface LandingInteractiveProps {
  testimonials: Testimonial[];
  projectSlug: string;
  projectName: string;
}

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
    } catch { /* ignore in headless */ }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#171717]/[0.08] bg-white p-2">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Wall of Love layout">
          {LAYOUT_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = layout === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLayout(id)}
                className={`inline-flex h-9 items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${
                  active ? "bg-[#1D4ED8] text-white" : "text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                }`}
              >
                <Icon size={16} strokeWidth={1.5} className={active ? "text-white" : "text-[#737373]"} />
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pr-1">
          <ThemeToggle theme={theme} onChange={setTheme} />
          <Link
            href={`/embed/${projectSlug}?layout=${layout}&theme=${theme}&accent=${encodeURIComponent(accent)}`}
            className={`inline-flex h-9 items-center gap-2 rounded-[8px] px-3 text-[13px] font-medium text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717] ${UI.focusTight}`}
          >
            Standalone
            <ExternalLink size={16} strokeWidth={1.5} className="text-[#737373]" />
          </Link>
        </div>
      </div>

      <div
        className={`rounded-[16px] border p-5 transition-colors duration-200 sm:p-8 ${
          theme === "dark"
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

      <div className="flex flex-col items-stretch justify-between gap-3 rounded-[12px] border border-[#171717]/[0.08] bg-white px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <Code2 size={16} strokeWidth={1.5} className="shrink-0 text-[#737373]" />
          <code className="font-mono-code truncate text-[12px] text-[#525252]">{snippet}</code>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className={`${UI.btnSecondary} h-9 min-w-[120px] shrink-0 px-4 text-[13px]`}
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
