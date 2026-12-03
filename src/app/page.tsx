import Link from "next/link";
import {
  ArrowRight,
  Check,
  Inbox,
  Layers,
  MessageSquare,
  Minus,
  Share2,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { HeroGallery } from "@/components/HeroGallery";
import { LandingInteractive } from "@/components/LandingInteractive";
import {
  getDashboardStats,
  getDefaultProject,
  listApprovedTestimonialsForWidget,
} from "@/lib/repository";

export const dynamic = "force-dynamic";

const COMPARISON_ROWS = [
  {
    feature: "Monthly price",
    r8Self: "$0 forever",
    r8Cloud: "$19 / mo",
    senja: "$29–$59 / mo",
    testimonialTo: "$50–$70 / mo",
  },
  {
    feature: "Unlimited testimonials and forms",
    r8Self: true,
    r8Cloud: true,
    senja: "Capped on free",
    testimonialTo: "Capped on starter",
  },
  {
    feature: "Four Wall of Love layouts",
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
    feature: "Own SQLite or PostgreSQL database",
    r8Self: true,
    r8Cloud: "Full export",
    senja: false,
    testimonialTo: false,
  },
  {
    feature: "Open-source AGPL-3.0 and Docker deploy",
    r8Self: true,
    r8Cloud: true,
    senja: false,
    testimonialTo: false,
  },
  {
    feature: "White-label embeds and custom domain",
    r8Self: "EE license",
    r8Cloud: true,
    senja: "$59 / mo",
    testimonialTo: "$70 / mo",
  },
];

function CellValue({
  value,
  emphasize = false,
}: {
  value: string | boolean;
  emphasize?: boolean;
}) {
  if (value === true) {
    return (
      <span className="inline-flex items-center text-[#16A34A]" aria-label="Included">
        <Check size={16} strokeWidth={1.5} />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center text-[#A1A1AA]" aria-label="Not included">
        <Minus size={16} strokeWidth={1.5} />
      </span>
    );
  }
  return (
    <span
      className={`tabular-nums ${
        emphasize ? "font-medium text-[#171717]" : "text-[#525252]"
      }`}
    >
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
    <div className="min-h-screen bg-[#FAFAFA] text-[#171717]">
      {/* Quiet Editorial Navigation */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#171717]/[0.08] bg-[#FAFAFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark size={28} />
            <span className="text-[16px] font-medium leading-none text-[#171717]">
              r8
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-[14px] text-[#525252] md:flex">
            <a
              href="#wall-of-love"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Live wall
            </a>
            <a
              href="#workflow"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Workflow
            </a>
            <a
              href="#compare"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Compare
            </a>
            <a
              href="#pricing"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-5">
            <Link
              href="/collect/demo"
              className="hidden text-[14px] text-[#525252] transition-colors duration-150 hover:text-[#171717] sm:inline-block"
            >
              Collection form
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-[34px] items-center justify-center rounded-[8px] bg-[#1D4ED8] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Asymmetric Editorial Gallery Split Hero */}
      <section className="border-b border-[#171717]/[0.08]">
        <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Left 5 Columns: Calm Typographic Statement */}
            <div className="r8-enter lg:col-span-5">
              <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.03em] text-[#171717] sm:text-[56px]">
                Real customer words, framed for your site
              </h1>

              <p className="mt-6 max-w-[32rem] text-[18px] leading-[28px] text-[#525252]">
                Collect testimonials through shareable forms, import posts from X and
                LinkedIn, moderate in one queue, and embed a fast Wall of Love with a
                single script tag.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#1D4ED8] px-5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                >
                  Open dashboard
                  <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
                <Link
                  href="/collect/demo"
                  className="inline-flex h-11 items-center justify-center rounded-[8px] border border-[#171717]/[0.12] bg-[#F4F4F5] px-5 text-[14px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#E4E4E7] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Try collection form
                </Link>
              </div>
            </div>

            {/* Right 7 Columns: Live Interactive Gallery Spotlight + Wall Preview */}
            <div className="r8-enter-delay lg:col-span-7">
              <HeroGallery
                testimonials={approvedTestimonials}
                avgRating={stats.avgRating}
                totalApproved={stats.approved}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Interactive Wall of Love */}
      <section id="wall-of-love" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[12px] leading-[16px] text-[#737373]">
              Live embed demo
            </p>
            <h2 className="mt-2 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] sm:text-[36px]">
              One database, four layouts
            </h2>
          </div>
          <p className="max-w-md text-[14px] leading-[22px] text-[#525252]">
            Every quote below renders live from this instance&apos;s SQLite database.
            Approve an entry in{" "}
            <Link
              href="/dashboard"
              className="text-[#171717] underline decoration-[#171717]/30 underline-offset-4 transition-colors duration-150 hover:decoration-[#171717]"
            >
              Dashboard
            </Link>{" "}
            and it updates here immediately.
          </p>
        </div>

        <LandingInteractive
          testimonials={approvedTestimonials}
          projectSlug={project.slug}
          projectName={project.name}
        />
      </section>

      {/* Workflow Overview */}
      <section
        id="workflow"
        className="border-y border-[#171717]/[0.08] bg-white py-20 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p className="text-[12px] leading-[16px] text-[#737373]">
              End-to-end workflow
            </p>
            <h2 className="mt-2 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] sm:text-[36px]">
              Collect, curate, and embed in one place
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: MessageSquare,
                title: "Collection forms",
                body: "Share a hosted link with guided prompt questions, star ratings, and optional video or browser audio uploads.",
                href: "/collect/demo",
                cta: "Open form",
              },
              {
                icon: Share2,
                title: "Social import",
                body: "Paste a link from X, LinkedIn, or Product Hunt. Auto-parses public metadata with a manual fallback editor.",
                href: "/dashboard?tab=import",
                cta: "Import a post",
              },
              {
                icon: Inbox,
                title: "Moderation inbox",
                body: "Public submissions enter pending review first. Approve, feature, edit, or archive before anything renders publicly.",
                href: "/dashboard",
                cta: "Review inbox",
              },
              {
                icon: Layers,
                title: "Widget studio",
                body: "Configure layout, light or dark surface, accent ink, and corner radius, then paste one auto-resizing script tag.",
                href: "/dashboard?tab=studio",
                cta: "Open studio",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-6 transition-colors duration-150 hover:border-[#171717]/20"
                >
                  <div>
                    <div className="mb-4 text-[#737373]">
                      <Icon size={16} strokeWidth={1.5} />
                    </div>
                    <h3 className="text-[15px] font-medium text-[#171717]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[22px] text-[#525252]">
                      {item.body}
                    </p>
                  </div>
                  <Link
                    href={item.href}
                    className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:text-[#1D4ED8]"
                  >
                    {item.cta}
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section id="compare" className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <div className="mb-10 max-w-2xl">
          <p className="text-[12px] leading-[16px] text-[#737373]">
            Transparent math
          </p>
          <h2 className="mt-2 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] sm:text-[36px]">
            Own your customer quotes without recurring rent
          </h2>
          <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">
            Hosted testimonial tools charge $29 to $70 per month to store and embed text
            quotes. r8 ships the complete engine under GNU AGPL-3.0.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#171717]/[0.08] bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#171717]/[0.08] bg-[#FAFAFA] text-[12px] font-medium text-[#737373]">
                <th className="px-5 py-4 font-medium">Capability</th>
                <th className="px-5 py-4 font-medium text-[#171717]">
                  r8 self-hosted
                </th>
                <th className="px-5 py-4 font-medium text-[#171717]">
                  r8 Cloud Pro
                </th>
                <th className="px-5 py-4 font-medium">Senja</th>
                <th className="px-5 py-4 font-medium">Testimonial.to</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171717]/[0.06]">
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className="transition-colors duration-150 hover:bg-[#FAFAFA]"
                >
                  <td className="px-5 py-4 text-[#171717]">{row.feature}</td>
                  <td className="px-5 py-4">
                    <CellValue value={row.r8Self} emphasize />
                  </td>
                  <td className="px-5 py-4">
                    <CellValue value={row.r8Cloud} />
                  </td>
                  <td className="px-5 py-4">
                    <CellValue value={row.senja} />
                  </td>
                  <td className="px-5 py-4">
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
        className="border-t border-[#171717]/[0.08] bg-white py-20 lg:py-24"
      >
        <div className="mx-auto max-w-5xl px-6">
          <div className="max-w-xl">
            <p className="text-[12px] leading-[16px] text-[#737373]">
              Open-core pricing
            </p>
            <h2 className="mt-2 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] sm:text-[36px]">
              Free to self-host, straightforward when managed
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Self-Hosted */}
            <div className="flex flex-col justify-between rounded-[16px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium text-[#171717]">
                    Community self-hosted
                  </span>
                  <span className="font-mono-code text-[12px] text-[#737373]">
                    AGPL-3.0
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-[36px] font-medium leading-none tabular-nums text-[#171717]">
                    $0
                  </span>
                  <span className="text-[13px] text-[#737373]">forever</span>
                </div>
                <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">
                  Run on Docker, Railway, Fly.io, Coolify, or a single VPS with no limits
                  on quotes or pageviews.
                </p>

                <ul className="mt-6 space-y-3 text-[14px] text-[#525252]">
                  {[
                    "Unlimited testimonials and collection forms",
                    "All four Wall of Love layouts with dark mode",
                    "X, LinkedIn, and Product Hunt social import",
                    "Local video and audio uploads plus S3 adapter",
                    "SQLite out of the box and PostgreSQL schema",
                  ].map((line) => (
                    <li key={line} className="flex items-center gap-3">
                      <Check
                        size={16}
                        strokeWidth={1.5}
                        className="shrink-0 text-[#525252]"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/dashboard"
                className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-4 text-[14px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#F4F4F5] active:scale-[0.98]"
              >
                Explore local instance
                <ArrowRight size={16} strokeWidth={1.5} />
              </Link>
            </div>

            {/* Cloud Pro */}
            <div className="flex flex-col justify-between rounded-[16px] border border-[#171717]/20 bg-white p-8 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium text-[#171717]">
                    r8 Cloud Pro
                  </span>
                  <span className="font-mono-code text-[12px] text-[#737373]">
                    Managed hosting
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-[36px] font-medium leading-none tabular-nums text-[#171717]">
                    $19
                  </span>
                  <span className="text-[13px] text-[#737373]">per month</span>
                </div>
                <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">
                  Managed edge CDN, white-label embeds, and automated mention discovery
                  via the enterprise module.
                </p>

                <ul className="mt-6 space-y-3 text-[14px] text-[#525252]">
                  {[
                    "Everything in Community self-hosted",
                    "Remove the Collected with r8 attribution link",
                    "Custom domains for collection forms and embeds",
                    "Auto-sync X and Product Hunt mentions",
                    "Team seats, backups, and managed video storage",
                  ].map((line) => (
                    <li key={line} className="flex items-center gap-3">
                      <Check
                        size={16}
                        strokeWidth={1.5}
                        className="shrink-0 text-[#1D4ED8]"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-3">
                <Link
                  href="/dashboard?tab=studio"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#1D4ED8] px-4 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98]"
                >
                  Preview in Widget Studio
                  <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
                <p className="text-center font-mono-code text-[12px] text-[#737373]">
                  Self-hosted EE license supported via R8_LICENSE_KEY
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#171717]/[0.08] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-[13px] text-[#737373] sm:flex-row">
          <div className="flex items-center gap-3">
            <BrandMark size={20} />
            <span>Open-source Wall of Love engine · GNU AGPL-3.0</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/dashboard"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Dashboard
            </Link>
            <Link
              href="/collect/demo"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Collection form
            </Link>
            <Link
              href="/embed/demo"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              Standalone embed
            </Link>
            <a
              href="/api/health"
              className="transition-colors duration-150 hover:text-[#171717]"
            >
              API health
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
