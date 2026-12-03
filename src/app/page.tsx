import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  Globe,
  Inbox,
  Layers,
  Lock,
  MessageSquareHeart,
  Share2,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";
import { LandingInteractive } from "@/components/LandingInteractive";
import {
  getDashboardStats,
  getDefaultProject,
  listApprovedTestimonialsForWidget,
} from "@/lib/repository";

export const dynamic = "force-dynamic";

const COMPARISON_ROWS = [
  {
    feature: "Monthly price (core product)",
    r8Self: "$0 forever",
    r8Cloud: "$19 / mo",
    senja: "$29–$59 / mo",
    testimonialTo: "$50–$70 / mo",
  },
  {
    feature: "Unlimited testimonials & forms",
    r8Self: true,
    r8Cloud: true,
    senja: "Capped on Free",
    testimonialTo: "Capped on Starter",
  },
  {
    feature: "Wall of Love layouts (Masonry, Marquee, Spotlight, Badge)",
    r8Self: true,
    r8Cloud: true,
    senja: true,
    testimonialTo: true,
  },
  {
    feature: "Social import (X, LinkedIn, Product Hunt)",
    r8Self: true,
    r8Cloud: true,
    senja: true,
    testimonialTo: true,
  },
  {
    feature: "Own your SQLite / PostgreSQL database",
    r8Self: true,
    r8Cloud: "Full export",
    senja: false,
    testimonialTo: false,
  },
  {
    feature: "Open-source AGPL-3.0 + Docker 1-min deploy",
    r8Self: true,
    r8Cloud: true,
    senja: false,
    testimonialTo: false,
  },
  {
    feature: "White-label (remove badge) + custom domain",
    r8Self: "EE license",
    r8Cloud: true,
    senja: "$59 / mo",
    testimonialTo: "$70 / mo",
  },
];

function CellValue({ value, highlight = false }: { value: string | boolean; highlight?: boolean }) {
  if (value === true) {
    return (
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
          highlight ? "bg-[#E5482E]/15 text-[#E5482E]" : "bg-[#15803D]/12 text-[#15803D]"
        }`}
      >
        <Check size={12} strokeWidth={2.5} />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#141210]/[0.06] text-[#9A958C]">
        <X size={12} strokeWidth={2.2} />
      </span>
    );
  }
  return (
    <span className={highlight ? "font-semibold text-[#141210]" : "text-[#5C5852]"}>
      {value}
    </span>
  );
}

export default function HomePage() {
  const project = getDefaultProject();
  const widgetFeed = listApprovedTestimonialsForWidget(project.slug);
  const stats = getDashboardStats(project.id);
  const approvedTestimonials = widgetFeed?.testimonials ?? [];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141210]">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#141210]/[0.08] bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5482E] font-mono-code text-sm font-bold text-white shadow-xs">
              r8
            </span>
            <span className="text-[15px] font-bold tracking-tight">r8</span>
            <span className="hidden rounded-full border border-[#141210]/10 bg-white px-2 py-0.5 font-mono-code text-[10px] font-medium text-[#6A655D] sm:inline-block">
              AGPL-3.0
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#5C5852] md:flex">
            <a href="#wall-of-love" className="transition-colors hover:text-[#141210]">
              Live Wall
            </a>
            <a href="#features" className="transition-colors hover:text-[#141210]">
              Workflow
            </a>
            <a href="#compare" className="transition-colors hover:text-[#141210]">
              vs Senja
            </a>
            <a href="#pricing" className="transition-colors hover:text-[#141210]">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/collect/demo"
              className="hidden rounded-xl border border-[#141210]/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#F4F2ED] sm:inline-flex"
            >
              Try Collection Form
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#141210] px-4 py-2 text-xs font-semibold text-[#FAF9F6] transition-colors hover:bg-[#2B2723]"
            >
              Open Dashboard
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="r8-editorial-grid relative border-b border-[#141210]/[0.07]">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#141210]/10 bg-white px-3.5 py-1.5 text-xs font-medium text-[#5C5852] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#15803D]" />
              <span>Open-source Senja &amp; Testimonial.to alternative</span>
              <span className="text-[#141210]/25">·</span>
              <span className="font-mono-code text-[11px] text-[#E5482E]">
                {stats.avgRating.toFixed(1)}★ across {stats.approved} live quotes
              </span>
            </div>

            <h1 className="font-display text-5xl leading-[1.03] tracking-tight text-[#141210] sm:text-7xl">
              Stop paying $59/mo to show{" "}
              <span className="italic text-[#E5482E]">customer love.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#5C5852] sm:text-lg">
              r8 gives you shareable testimonial collection forms, X &amp; LinkedIn social
              import, a clean moderation inbox, and one-line Wall of Love embeds. Self-host
              for free with SQLite or PostgreSQL, or run on Cloud Pro for $19/mo.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E5482E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#CE3C24]"
              >
                Launch Dashboard
                <ArrowRight size={15} />
              </Link>
              <Link
                href="/collect/demo"
                className="inline-flex items-center gap-2 rounded-xl border border-[#141210]/14 bg-white px-5 py-3 text-sm font-semibold text-[#141210] transition-colors hover:bg-[#F4F2ED]"
              >
                <MessageSquareHeart size={15} className="text-[#E5482E]" />
                Submit a Live Testimonial
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs text-[#6A655D]">
              <span className="inline-flex items-center gap-1.5">
                <Terminal size={13} className="text-[#141210]" />
                <code className="font-mono-code">docker compose up</code> ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-[#15803D]" />
                Strict XSS &amp; URL sanitization
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database size={13} className="text-[#141210]" />
                Zero-config SQLite + Postgres schema
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Interactive Wall of Love (Powered by r8 itself!) */}
      <section id="wall-of-love" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-xs font-semibold uppercase tracking-widest text-[#E5482E]">
              Live Embed Demo · Powered by r8
            </p>
            <h2 className="font-display mt-2 text-4xl tracking-tight sm:text-5xl">
              One database. Four instant layouts.
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#5C5852]">
            Every card below is served live from this instance&apos;s SQLite database. Approve
            a new quote in <Link href="/dashboard" className="font-semibold text-[#141210] underline decoration-[#E5482E]/50 underline-offset-4">Dashboard</Link> and it appears here instantly.
          </p>
        </div>

        <LandingInteractive
          testimonials={approvedTestimonials}
          projectSlug={project.slug}
          projectName={project.name}
        />
      </section>

      {/* End-to-End Workflow Bento */}
      <section
        id="features"
        className="border-y border-[#141210]/[0.08] bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono-code text-xs font-semibold uppercase tracking-widest text-[#E5482E]">
              Built for craft &amp; speed
            </p>
            <h2 className="font-display mt-2 text-4xl tracking-tight sm:text-5xl">
              Everything you need to collect, curate, and embed social proof.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: MessageSquareHeart,
                title: "Guided Collection Forms",
                body: "Share /collect/demo with custom prompt questions, 1–5 star ratings, and optional video or browser audio clip uploads.",
                href: "/collect/demo",
                cta: "Open form",
              },
              {
                icon: Share2,
                title: "Social Importer",
                body: "Paste an X/Twitter, LinkedIn, or Product Hunt URL. Auto-parses via fxtwitter/oEmbed with a clean manual editor fallback.",
                href: "/dashboard?tab=import",
                cta: "Import a post",
              },
              {
                icon: Inbox,
                title: "Strict Moderation Inbox",
                body: "Every public submission enters Pending first. Approve, Feature, Tag, Edit, or Archive — unapproved quotes never leak to embeds.",
                href: "/dashboard",
                cta: "Review inbox",
              },
              {
                icon: Layers,
                title: "Widget Studio + widget.js",
                body: "Tune layout, light/dark mode, accent color, and border radius. Drop one auto-resizing <script> tag into any stack.",
                href: "/dashboard?tab=studio",
                cta: "Customize widget",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-2xl border border-[#141210]/[0.08] bg-[#FAF9F6] p-5 transition-colors hover:border-[#141210]/20"
                >
                  <div>
                    <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#141210]/[0.08] bg-white text-[#E5482E]">
                      <Icon size={18} />
                    </div>
                    <h3 className="text-base font-bold tracking-tight">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5C5852]">
                      {item.body}
                    </p>
                  </div>
                  <Link
                    href={item.href}
                    className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#141210] hover:text-[#E5482E]"
                  >
                    {item.cta}
                    <ArrowRight size={12} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison vs Senja & Testimonial.to */}
      <section id="compare" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-10 max-w-2xl">
          <p className="font-mono-code text-xs font-semibold uppercase tracking-widest text-[#E5482E]">
            Transparent Math
          </p>
          <h2 className="font-display mt-2 text-4xl tracking-tight sm:text-5xl">
            Why pay $700/year to host JSON quotes?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5852]">
            Senja ($29–$59/mo) and Testimonial.to ($50–$70/mo) charge recurring SaaS rent
            for simple embeddable widgets. r8 gives you the entire engine under AGPL-3.0.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#141210]/[0.09] bg-white shadow-2xs">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#141210]/[0.08] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#6A655D]">
                <th className="px-5 py-4">Capability</th>
                <th className="bg-[#E5482E]/[0.06] px-5 py-4 text-[#141210]">
                  r8 Self-Hosted
                </th>
                <th className="px-5 py-4 text-[#141210]">r8 Cloud Pro</th>
                <th className="px-5 py-4">Senja</th>
                <th className="px-5 py-4">Testimonial.to</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141210]/[0.06]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-[#FAF9F6]/60">
                  <td className="px-5 py-3.5 font-medium text-[#141210]">
                    {row.feature}
                  </td>
                  <td className="bg-[#E5482E]/[0.03] px-5 py-3.5">
                    <CellValue value={row.r8Self} highlight />
                  </td>
                  <td className="px-5 py-3.5">
                    <CellValue value={row.r8Cloud} />
                  </td>
                  <td className="px-5 py-3.5">
                    <CellValue value={row.senja} />
                  </td>
                  <td className="px-5 py-3.5">
                    <CellValue value={row.testimonialTo} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Open-Core Pricing */}
      <section
        id="pricing"
        className="border-t border-[#141210]/[0.08] bg-[#F4F1EA]/60 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono-code text-xs font-semibold uppercase tracking-widest text-[#E5482E]">
              Open-Core Pricing
            </p>
            <h2 className="font-display mt-2 text-4xl tracking-tight sm:text-5xl">
              Free to self-host. Fair when managed.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Self-Hosted AGPL */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#141210]/10 bg-white p-7 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase tracking-wider text-[#5C5852]">
                    Community Self-Hosted
                  </span>
                  <span className="rounded-full bg-[#F4F2ED] px-2.5 py-0.5 font-mono-code text-[11px] font-medium text-[#5C5852]">
                    AGPL-3.0
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-6xl">$0</span>
                  <span className="text-sm text-[#6A655D]">/ forever</span>
                </div>
                <p className="mt-3 text-sm text-[#5C5852]">
                  Run on Docker, Railway, Fly.io, Coolify, or a $4 VPS. Zero artificial
                  limits on quotes or pageviews.
                </p>

                <ul className="mt-6 space-y-2.5 text-sm text-[#26231F]">
                  {[
                    "Unlimited testimonials & collection forms",
                    "All 4 Wall of Love layouts + dark mode",
                    "X, LinkedIn, and Product Hunt social import",
                    "Local video/audio clips + S3 adapter",
                    "Zero-config SQLite + PostgreSQL schema",
                    "Subtle 'Collected with r8' viral badge",
                  ].map((line) => (
                    <li key={line} className="flex items-center gap-2.5">
                      <Check size={15} className="shrink-0 text-[#15803D]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/dashboard"
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-4 py-3 text-sm font-semibold text-[#141210] transition-colors hover:bg-[#EFECE4]"
              >
                Explore Local Instance
                <ArrowRight size={14} />
              </Link>
            </div>

            {/* Cloud Pro */}
            <div className="relative flex flex-col justify-between rounded-3xl border border-[#141210] bg-[#141210] p-7 text-[#FAF9F6] shadow-xl">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase tracking-wider text-[#FDBA74]">
                    r8 Cloud Pro
                  </span>
                  <span className="rounded-full bg-[#E5482E] px-2.5 py-0.5 font-mono-code text-[11px] font-semibold text-white">
                    SAVE $40+/MO VS SENJA
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-6xl">$19</span>
                  <span className="text-sm text-[#A8A49C]">/ month</span>
                </div>
                <p className="mt-3 text-sm text-[#B8B4AC]">
                  Zero-maintenance global edge CDN, white-label embeds, and automated
                  social mention discovery via the enterprise module.
                </p>

                <ul className="mt-6 space-y-2.5 text-sm text-[#E9E6DF]">
                  {[
                    "Everything in Community Self-Hosted",
                    "Remove 'Collected with r8' branding badge",
                    "Custom domains (love.yourdomain.com)",
                    "Auto-sync X & Product Hunt mentions",
                    "3 team seats + Slack moderation alerts",
                    "Managed Postgres backups & global video CDN",
                  ].map((line) => (
                    <li key={line} className="flex items-center gap-2.5">
                      <Check size={15} className="shrink-0 text-[#E5482E]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 flex flex-col gap-2">
                <Link
                  href="/dashboard?tab=studio"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E5482E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#CE3C24]"
                >
                  Preview Pro in Widget Studio
                  <ArrowRight size={14} />
                </Link>
                <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[#9A968E]">
                  <Lock size={11} />
                  Self-hosted EE license key also supported via R8_LICENSE_KEY
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#141210]/[0.08] bg-[#FAF9F6]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-[#6A655D] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#E5482E] font-mono-code text-[11px] font-bold text-white">
              r8
            </span>
            <span>Open-source Wall of Love engine · GNU AGPL-3.0</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/dashboard" className="hover:text-[#141210]">
              Dashboard
            </Link>
            <Link href="/collect/demo" className="hover:text-[#141210]">
              Collection Form
            </Link>
            <Link href="/embed/demo" className="hover:text-[#141210]">
              Raw Embed
            </Link>
            <a href="/api/health" className="inline-flex items-center gap-1 hover:text-[#141210]">
              <Globe size={12} />
              API Health
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
