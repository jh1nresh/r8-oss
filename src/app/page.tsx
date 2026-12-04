import Link from "next/link";
import { ArrowRight, Check, Inbox, Layers, MessageSquare, Minus, Share2 } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { HeroGallery } from "@/components/HeroGallery";
import { LandingInteractive } from "@/components/LandingInteractive";
import { UI } from "@/lib/ui";
import { getDashboardStats, getDefaultProject, listApprovedTestimonialsForWidget } from "@/lib/repository";

export const dynamic = "force-dynamic";

const COMPARISON_ROWS: [string, string | boolean, string | boolean, string | boolean, string | boolean][] = [
  ["Monthly price", "$0 forever", "$19 / mo", "$29–$59 / mo", "$50–$70 / mo"],
  ["Unlimited testimonials and forms", true, true, "Capped on free", "Capped on starter"],
  ["Four Wall of Love layouts", true, true, true, true],
  ["Social import (X, LinkedIn, Product Hunt)", true, true, true, true],
  ["Own SQLite or PostgreSQL database", true, "Full export", false, false],
  ["Open-source AGPL-3.0 and Docker deploy", true, true, false, false],
  ["White-label embeds and custom domain", "EE license", true, "$59 / mo", "$70 / mo"],
];

const WORKFLOW_ITEMS = [
  { icon: MessageSquare, title: "Collection forms", body: "Share a hosted link with guided prompt questions, star ratings, and optional video or browser audio uploads.", href: "/collect/demo", cta: "Open form" },
  { icon: Share2, title: "Social import", body: "Paste a link from X, LinkedIn, or Product Hunt. Auto-parses public metadata with a manual fallback editor.", href: "/dashboard?tab=import", cta: "Import a post" },
  { icon: Inbox, title: "Moderation inbox", body: "Public submissions enter pending review first. Approve, feature, edit, or archive before anything renders publicly.", href: "/dashboard", cta: "Review inbox" },
  { icon: Layers, title: "Widget studio", body: "Configure layout, light or dark surface, accent ink, and corner radius, then paste one auto-resizing script tag.", href: "/dashboard?tab=studio", cta: "Open studio" },
];

const PRICING_TIERS = [
  {
    name: "Community self-hosted", tag: "AGPL-3.0", price: "$0", cadence: "forever", featured: false,
    summary: "Run on Docker, Railway, Fly.io, Coolify, or a single VPS with no limits on quotes or pageviews.",
    bullets: ["Unlimited testimonials and collection forms", "All four Wall of Love layouts with dark mode", "X, LinkedIn, and Product Hunt social import", "Local video and audio uploads plus S3 adapter", "SQLite out of the box and PostgreSQL schema"],
    href: "/dashboard", cta: "Explore local instance",
  },
  {
    name: "r8 Cloud Pro", tag: "Managed hosting", price: "$19", cadence: "per month", featured: true,
    summary: "Managed edge CDN, white-label embeds, and automated mention discovery via the enterprise module.",
    bullets: ["Everything in Community self-hosted", "Remove the Collected with r8 attribution link", "Custom domains for collection forms and embeds", "Auto-sync X and Product Hunt mentions", "Team seats, backups, and managed video storage"],
    href: "/dashboard?tab=studio", cta: "Preview in Widget Studio",
    footnote: "Self-hosted EE license supported via R8_LICENSE_KEY",
  },
];

function CellValue({ value, emphasize = false }: { value: string | boolean; emphasize?: boolean }) {
  if (value === true) return <span className="inline-flex items-center text-[#16A34A]" aria-label="Included"><Check size={16} strokeWidth={1.5} /></span>;
  if (value === false) return <span className="inline-flex items-center text-[#A1A1AA]" aria-label="Not included"><Minus size={16} strokeWidth={1.5} /></span>;
  return <span className={`tabular-nums ${emphasize ? "font-medium text-[#171717]" : "text-[#525252]"}`}>{value}</span>;
}

export default function HomePage() {
  const project = getDefaultProject();
  const approved = listApprovedTestimonialsForWidget(project.slug)?.testimonials ?? [];
  const stats = getDashboardStats(project.id);

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] text-[#171717]">
      <header className="sticky top-0 z-30 h-16 border-b border-[#171717]/[0.08] bg-[#FAFAFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className={`flex items-center gap-3 rounded-[6px] ${UI.focusTight}`}><BrandMark size={28} /><span className="text-[16px] font-medium leading-none">r8</span></Link>
          <nav className="hidden items-center gap-8 text-[14px] text-[#525252] md:flex">
            {[["#wall-of-love", "Live wall"], ["#workflow", "Workflow"], ["#compare", "Compare"], ["#pricing", "Pricing"]].map(([href, label]) => (
              <a key={href} href={href} className={`rounded-[4px] transition-colors duration-150 hover:text-[#171717] ${UI.focusTight}`}>{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-5">
            <Link href="/collect/demo" className={`hidden text-[14px] text-[#525252] transition-colors duration-150 hover:text-[#171717] sm:inline-block ${UI.focusTight}`}>Collection form</Link>
            <Link href="/dashboard" className={`${UI.btnPrimary} h-[34px] px-4 text-[13px]`}>Dashboard</Link>
          </div>
        </div>
      </header>

      <section className="border-b border-[#171717]/[0.08]">
        <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="r8-enter lg:col-span-5">
              <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[56px]">Real customer words, framed for your site</h1>
              <p className="mt-6 max-w-[32rem] text-[18px] leading-[28px] text-[#525252]">
                Collect testimonials through shareable forms, import posts from X and LinkedIn, moderate in one queue, and embed a fast Wall of Love with a single script tag.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/dashboard" className={`${UI.btnPrimary} h-11 px-5 text-[14px]`}>Open dashboard<ArrowRight size={16} strokeWidth={1.5} /></Link>
                <Link href="/collect/demo" className={`${UI.btnSecondary} h-11 px-5 text-[14px]`}>Try collection form</Link>
              </div>
            </div>
            <div className="r8-enter-delay min-w-0 lg:col-span-7">
              <HeroGallery testimonials={approved} avgRating={stats.avgRating} totalApproved={stats.approved} />
            </div>
          </div>
        </div>
      </section>

      <section id="wall-of-love" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[12px] leading-[16px] text-[#737373]">Live embed demo</p>
            <h2 className="mt-2 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[36px]">One database, four layouts</h2>
          </div>
          <p className="max-w-md text-[14px] leading-[22px] text-[#525252]">
            Every quote below renders live from this instance&apos;s SQLite database. Approve an entry in{" "}
            <Link href="/dashboard" className={`text-[#171717] underline decoration-[#171717]/30 underline-offset-4 transition-colors duration-150 hover:decoration-[#171717] ${UI.focusTight}`}>Dashboard</Link>{" "}
            and it updates here immediately.
          </p>
        </div>
        <LandingInteractive testimonials={approved} projectSlug={project.slug} projectName={project.name} />
      </section>

      <section id="workflow" className="border-y border-[#171717]/[0.08] bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-[12px] leading-[16px] text-[#737373]">End-to-end workflow</p>
          <h2 className="mt-2 max-w-2xl text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[36px]">Collect, curate, and embed in one place</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_ITEMS.map(({ icon: Icon, title, body, href, cta }) => (
              <div key={title} className="flex flex-col justify-between rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-6 transition-colors duration-150 hover:border-[#171717]/20">
                <div>
                  <div className="mb-4 text-[#737373]"><Icon size={16} strokeWidth={1.5} /></div>
                  <h3 className="text-[15px] font-medium">{title}</h3>
                  <p className="mt-2 text-[14px] leading-[22px] text-[#525252]">{body}</p>
                </div>
                <Link href={href} className={`mt-6 inline-flex items-center gap-2 text-[13px] font-medium transition-colors duration-150 hover:text-[#1D4ED8] ${UI.focusTight}`}>{cta}<ArrowRight size={16} strokeWidth={1.5} /></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="compare" className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <div className="mb-10 max-w-2xl">
          <p className="text-[12px] leading-[16px] text-[#737373]">Transparent math</p>
          <h2 className="mt-2 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[36px]">Own your customer quotes without recurring rent</h2>
          <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">Hosted testimonial tools charge $29 to $70 per month to store and embed text quotes. r8 ships the complete engine under GNU AGPL-3.0.</p>
        </div>
        <div className="overflow-x-auto rounded-[12px] border border-[#171717]/[0.08] bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#171717]/[0.08] bg-[#FAFAFA] text-[12px] font-medium text-[#737373]">
                <th className="px-5 py-4 font-medium">Capability</th>
                <th className="px-5 py-4 font-medium text-[#171717]">r8 self-hosted</th>
                <th className="px-5 py-4 font-medium text-[#171717]">r8 Cloud Pro</th>
                <th className="px-5 py-4 font-medium">Senja</th>
                <th className="px-5 py-4 font-medium">Testimonial.to</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171717]/[0.06]">
              {COMPARISON_ROWS.map(([feature, r8Self, r8Cloud, senja, testimonialTo]) => (
                <tr key={feature} className="transition-colors duration-150 hover:bg-[#FAFAFA]">
                  <td className="px-5 py-4">{feature}</td>
                  <td className="px-5 py-4"><CellValue value={r8Self} emphasize /></td>
                  <td className="px-5 py-4"><CellValue value={r8Cloud} /></td>
                  <td className="px-5 py-4"><CellValue value={senja} /></td>
                  <td className="px-5 py-4"><CellValue value={testimonialTo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="pricing" className="border-t border-[#171717]/[0.08] bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-5xl px-6">
          <p className="text-[12px] leading-[16px] text-[#737373]">Open-core pricing</p>
          <h2 className="mt-2 max-w-xl text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[36px]">Free to self-host, straightforward when managed</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PRICING_TIERS.map((tier) => (
              <div key={tier.name} className={`flex flex-col justify-between rounded-[16px] border p-8 ${tier.featured ? "border-[#171717]/20 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]" : "border-[#171717]/[0.08] bg-[#FAFAFA]"}`}>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-medium">{tier.name}</span>
                    <span className="font-mono-code text-[12px] text-[#737373]">{tier.tag}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-[36px] font-medium leading-none tabular-nums">{tier.price}</span>
                    <span className="text-[13px] text-[#737373]">{tier.cadence}</span>
                  </div>
                  <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">{tier.summary}</p>
                  <ul className="mt-6 space-y-3 text-[14px] text-[#525252]">
                    {tier.bullets.map((line) => (
                      <li key={line} className="flex items-center gap-3">
                        <Check size={16} strokeWidth={1.5} className={`shrink-0 ${tier.featured ? "text-[#1D4ED8]" : "text-[#525252]"}`} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-8 space-y-3">
                  <Link href={tier.href} className={`${tier.featured ? UI.btnPrimary : `${UI.btnOutline} text-[#171717]`} h-11 w-full px-4 text-[14px]`}>
                    {tier.cta}<ArrowRight size={16} strokeWidth={1.5} />
                  </Link>
                  {tier.footnote && <p className="text-center font-mono-code text-[12px] text-[#737373]">{tier.footnote}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#171717]/[0.08] bg-[#FAFAFA] pb-[env(safe-area-inset-bottom,0px)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-[13px] text-[#737373] sm:flex-row">
          <div className="flex items-center gap-3"><BrandMark size={20} /><span>Open-source Wall of Love engine · GNU AGPL-3.0</span></div>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/dashboard" className={`transition-colors duration-150 hover:text-[#171717] ${UI.focusTight}`}>Dashboard</Link>
            <Link href="/collect/demo" className={`transition-colors duration-150 hover:text-[#171717] ${UI.focusTight}`}>Collection form</Link>
            <Link href="/embed/demo" className={`transition-colors duration-150 hover:text-[#171717] ${UI.focusTight}`}>Standalone embed</Link>
            <a href="/api/health" className={`transition-colors duration-150 hover:text-[#171717] ${UI.focusTight}`}>API health</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
