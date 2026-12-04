"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive, Bookmark, Check, CheckCircle2, ClipboardCopy, Code2, ExternalLink,
  FileText, Home, Inbox, Loader2, Lock, Pencil, Plus, Search, Share2, Sliders, Trash2, X,
} from "lucide-react";
import type { EnterpriseEntitlements } from "@ee/index";
import type {
  CollectionForm, ModerationStatus, Project, Testimonial, TestimonialSource, WidgetLayout, WidgetTheme,
} from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { StarRating } from "./StarRating";
import {
  AuthorAvatar, LAYOUT_OPTIONS, STUDIO_INK_SWATCHES, TestimonialCard, ThemeToggle,
  UI, WallOfLove, formatCount, formatShortDate, normalizeAccent, pluralize, sourceLabel,
} from "./WallOfLove";

type DashboardTab = "inbox" | "studio" | "import" | "forms";

const TAB_TITLES: Record<DashboardTab, string> = {
  inbox: "Moderation inbox", studio: "Widget studio", import: "Social import", forms: "Collection forms",
};
const EMPTY_IMPORT = {
  source: "x" as TestimonialSource, sourceUrl: "", quote: "", authorName: "", authorHandle: "",
  authorRole: "", authorCompany: "", authorAvatarUrl: "", rating: 5, tags: "social-import",
};
const EMPTY_FORM = {
  slug: "", title: "", subtitle: "",
  promptsText: "What problem were you trying to solve?\nWhat results have you seen since switching?",
  thankYouMessage: "Your testimonial has been submitted for review.",
  accentColor: "#1D4ED8", allowVideo: true,
};
const SAMPLE_LINKS = [
  { label: "X post", url: "https://x.com/rauchg/status/1890000000001" },
  { label: "LinkedIn", url: "https://www.linkedin.com/posts/alex-rivera-saas-wall-of-love" },
  { label: "Product Hunt", url: "https://www.producthunt.com/posts/r8-open-source-testimonials" },
];

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

const Field = ({ label, span2 = false, children }: { label: string; span2?: boolean; children: React.ReactNode }) => (
  <div className={span2 ? "sm:col-span-2" : undefined}>
    <label className="mb-2 block text-[12px] text-[#525252]">{label}</label>
    {children}
  </div>
);

export function DashboardClient({
  project, initialTestimonials, initialForms, entitlements, initialTab = "inbox",
}: {
  project: Project; initialTestimonials: Testimonial[]; initialForms: CollectionForm[];
  entitlements: EnterpriseEntitlements; initialTab?: DashboardTab;
}) {
  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [testimonials, setTestimonials] = useState(initialTestimonials);
  const [forms, setForms] = useState(initialForms);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<ModerationStatus | "all" | "featured">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ quote: string; authorName: string; authorRole: string; authorCompany: string; rating: number; tags: string } | null>(null);

  const [studio, setStudio] = useState({
    layout: "masonry" as WidgetLayout, theme: "light" as WidgetTheme, accent: normalizeAccent(project.accentColor),
    radius: 12, showRatings: true, showDates: true, featuredOnly: false, hideBadge: false,
  });

  const [importUrl, setImportUrl] = useState("");
  const [importBusy, setImportBusy] = useState<"parse" | "save" | null>(null);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importDraft, setImportDraft] = useState(EMPTY_IMPORT);

  const [editingFormSlug, setEditingFormSlug] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formDraft, setFormDraft] = useState(EMPTY_FORM);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
      notify("Copied to clipboard");
    } catch {
      notify("Select and copy manually");
    }
  };

  const stats = useMemo(() => {
    let approved = 0, pending = 0, archived = 0, featured = 0, ratingSum = 0, approvedThisWeek = 0;
    const weekCutoff = Date.now() - 7 * 86_400_000;
    for (const t of testimonials) {
      if (t.status === "approved") {
        approved++; ratingSum += t.rating;
        if (t.featured) featured++;
        const ts = Date.parse(t.createdAt);
        if (Number.isFinite(ts) && ts >= weekCutoff) approvedThisWeek++;
      } else if (t.status === "pending") pending++;
      else archived++;
    }
    return { total: testimonials.length, approved, approvedThisWeek, pending, archived, featured, avgRating: approved ? ratingSum / approved : 0 };
  }, [testimonials]);

  const filteredTestimonials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return testimonials.filter((t) => {
      if (statusFilter === "featured" ? !t.featured || t.status !== "approved" : statusFilter !== "all" && t.status !== statusFilter) return false;
      return !q || `${t.quote} ${t.authorName} ${t.authorCompany} ${t.authorRole} ${t.tags.join(" ")}`.toLowerCase().includes(q);
    });
  }, [testimonials, statusFilter, searchQuery]);

  const approvedForStudio = useMemo(
    () => testimonials.filter((t) => t.status === "approved" && (!studio.featuredOnly || t.featured)),
    [testimonials, studio.featuredOnly]
  );

  const patchTestimonial = async (id: string, payload: Record<string, unknown>, msg: string) => {
    try {
      const { testimonial } = await apiJson<{ testimonial: Testimonial }>(`/api/testimonials/${encodeURIComponent(id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      setTestimonials((prev) => prev.map((item) => (item.id === id ? testimonial : item)));
      notify(msg);
    } catch (e) { notify(e instanceof Error ? e.message : "Update failed"); }
  };

  const removeTestimonial = async (id: string) => {
    try {
      await apiJson(`/api/testimonials/${encodeURIComponent(id)}`, { method: "DELETE" });
      setTestimonials((prev) => prev.filter((item) => item.id !== id));
      notify("Testimonial deleted");
    } catch { notify("Failed to delete testimonial"); }
  };

  const handleParseSocialUrl = async (targetUrl?: string) => {
    const url = (targetUrl ?? importUrl).trim();
    if (!url) return setImportError("Paste an X, LinkedIn, or Product Hunt URL first");
    setImportBusy("parse"); setImportError(null); setImportNote(null);
    try {
      const { preview: p } = await apiJson<{ preview: typeof EMPTY_IMPORT & { fetchedLive: boolean; note?: string } }>("/api/import", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "parse", url }),
      });
      setImportDraft((prev) => ({
        ...prev, source: p.source, sourceUrl: p.sourceUrl, quote: p.quote || prev.quote,
        authorName: p.authorName || prev.authorName, authorHandle: p.authorHandle || prev.authorHandle,
        authorRole: p.authorRole || prev.authorRole, authorCompany: p.authorCompany || prev.authorCompany,
        authorAvatarUrl: p.authorAvatarUrl || "",
      }));
      setImportNote(p.fetchedLive ? "Post content fetched. Review the fields below and save." : p.note || "URL verified. Complete the quote below and save.");
    } catch (e) { setImportError(e instanceof Error ? e.message : "Could not parse URL"); }
    finally { setImportBusy(null); }
  };

  const handleSaveImport = async (status: "pending" | "approved") => {
    setImportBusy("save"); setImportError(null);
    try {
      const { testimonial } = await apiJson<{ testimonial: Testimonial }>("/api/import", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ save: true, status, ...importDraft }),
      });
      setTestimonials((prev) => [testimonial, ...prev]);
      setImportUrl(""); setImportDraft(EMPTY_IMPORT); setImportNote(null);
      notify(status === "approved" ? "Imported and published to Wall of Love" : "Saved to pending inbox");
      setTab("inbox");
    } catch (e) { setImportError(e instanceof Error ? e.message : "Save failed"); }
    finally { setImportBusy(null); }
  };

  const resetFormBuilder = () => { setEditingFormSlug(null); setFormError(null); setFormDraft(EMPTY_FORM); };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault(); setFormSaving(true); setFormError(null);
    const body = {
      title: formDraft.title, subtitle: formDraft.subtitle,
      prompts: formDraft.promptsText.split("\n").map((l) => l.trim()).filter(Boolean),
      thankYouMessage: formDraft.thankYouMessage, accentColor: formDraft.accentColor, allowVideo: formDraft.allowVideo,
    };
    try {
      const { form } = await apiJson<{ form: CollectionForm }>(
        editingFormSlug ? `/api/forms/${encodeURIComponent(editingFormSlug)}` : "/api/forms",
        {
          method: editingFormSlug ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editingFormSlug ? body : { ...body, projectId: project.id, slug: formDraft.slug }),
        }
      );
      setForms((prev) => editingFormSlug ? prev.map((f) => (f.slug === editingFormSlug ? form : f)) : [form, ...prev]);
      notify(editingFormSlug ? "Collection form updated" : `Created /collect/${form.slug}`);
      resetFormBuilder();
    } catch (err) { setFormError(err instanceof Error ? err.message : "Form save failed"); }
    finally { setFormSaving(false); }
  };

  const handleDeleteForm = async (slug: string) => {
    try {
      await apiJson(`/api/forms/${encodeURIComponent(slug)}`, { method: "DELETE" });
      setForms((prev) => prev.filter((f) => f.slug !== slug));
      if (editingFormSlug === slug) resetFormBuilder();
      notify(`Deleted /collect/${slug}`);
    } catch { notify("Failed to delete form"); }
  };

  const effectiveHideBadge = entitlements.features.remove_badge && studio.hideBadge;
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3102";
  const scriptSnippet = `<script src="${origin}/widget.js" data-project="${project.slug}" data-layout="${studio.layout}" data-theme="${studio.theme}" data-accent="${studio.accent}" data-radius="${studio.radius}" data-ratings="${studio.showRatings}" data-dates="${studio.showDates}"${studio.featuredOnly ? ' data-featured="true"' : ""}${effectiveHideBadge ? ' data-hide-badge="true"' : ""} async></script>`;
  const embedPath = `/embed/${project.slug}?layout=${studio.layout}&theme=${studio.theme}&accent=${encodeURIComponent(studio.accent)}&radius=${studio.radius}&ratings=${studio.showRatings}&dates=${studio.showDates}&featured=${studio.featuredOnly}&hideBadge=${effectiveHideBadge}`;
  const iframeSnippet = `<iframe src="${origin}${embedPath}" width="100%" height="560" frameborder="0" loading="lazy" title="Wall of Love powered by r8"></iframe>`;
  const compactInput = `${UI.input} h-10 sm:h-9 sm:text-[13px]`;

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] text-[#171717] lg:flex">
      <aside className="flex w-full shrink-0 flex-col border-b border-[#171717]/[0.08] bg-[#FAFAFA] lg:sticky lg:top-0 lg:h-[100dvh] lg:w-[248px] lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-[#171717]/[0.08] px-4">
          <Link href="/" className={`flex items-center gap-3 rounded-[6px] ${UI.focusTight}`}>
            <BrandMark size={24} /><span className="text-[16px] font-medium leading-none">r8</span>
          </Link>
          <span className="font-mono-code truncate text-[12px] text-[#737373]">{project.slug}</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 [overscroll-behavior:contain]">
          <div className="px-2 pb-2 text-[12px] text-[#737373]">Workspace</div>
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col" role="tablist" aria-label="Dashboard sections">
            {([
              { id: "inbox", label: "Inbox", icon: Inbox, count: stats.pending || undefined },
              { id: "studio", label: "Widget studio", icon: Sliders, count: undefined },
              { id: "import", label: "Social import", icon: Share2, count: undefined },
              { id: "forms", label: "Forms", icon: FileText, count: forms.length },
            ] as const).map(({ id, label, icon: Icon, count }) => {
              const active = tab === id;
              return (
                <button key={id} type="button" role="tab" aria-selected={active} onClick={() => setTab(id)}
                  className={`flex h-9 shrink-0 items-center justify-between gap-2 rounded-[8px] px-2 text-[14px] transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${
                    active ? "border border-[#171717]/[0.08] bg-white font-medium text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.04)]" : "border border-transparent text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                  }`}>
                  <span className="flex items-center gap-2"><Icon size={16} strokeWidth={1.5} className={active ? "text-[#171717]" : "text-[#737373]"} /><span>{label}</span></span>
                  {count !== undefined && <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">{formatCount(count)}</span>}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 hidden px-2 pb-2 text-[12px] text-[#737373] lg:block">Public views</div>
          <div className="hidden flex-col gap-1 lg:flex">
            {[
              { href: "/collect/demo", label: "Collection form", icon: ExternalLink },
              { href: embedPath, label: "Standalone embed", icon: Code2 },
              { href: "/", label: "Landing page", icon: Home },
            ].map(({ href, label, icon: Icon }) => (
              <Link key={label} href={href} className={`flex h-9 items-center gap-2 rounded-[8px] px-2 text-[14px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717] ${UI.focusTight}`}>
                <Icon size={16} strokeWidth={1.5} className="shrink-0 text-[#737373]" /><span>{label}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="hidden border-t border-[#171717]/[0.08] px-4 py-3 font-mono-code text-[12px] text-[#737373] lg:block">
          {entitlements.tier === "community" ? "Community" : entitlements.tier} · AGPL-3.0
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#171717]/[0.08] bg-[#FAFAFA]/95 px-6 backdrop-blur-sm lg:px-8">
          <h1 className="truncate text-[18px] font-medium leading-[24px]">{TAB_TITLES[tab]}</h1>
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/collect/demo" className={`hidden text-[13px] text-[#525252] transition-colors duration-150 hover:text-[#171717] sm:inline-block ${UI.focusTight}`}>Open form</Link>
            <button type="button" onClick={() => copyText(scriptSnippet, "header-script")} className={`${UI.btnPrimary} h-[34px] min-w-[120px] px-4 text-[13px]`}>
              {copiedKey === "header-script" ? <Check size={16} strokeWidth={1.5} /> : <ClipboardCopy size={16} strokeWidth={1.5} />}
              {copiedKey === "header-script" ? "Copied" : "Copy embed"}
            </button>
          </div>
        </header>

        {toast && (
          <div role="status" aria-live="polite" className="r8-enter fixed right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom,1.5rem))] z-50 flex items-center gap-2 rounded-[8px] bg-[#171717] px-4 py-3 text-[13px] font-medium text-[#FAFAFA] shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
            <CheckCircle2 size={16} strokeWidth={1.5} className="shrink-0 text-[#4CC38A]" />{toast}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-6 pb-[max(2rem,env(safe-area-inset-bottom,2rem))] lg:p-8">
          {tab === "inbox" && (
            <div className="space-y-6">
              <section aria-label="Workspace metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { label: "Approved live", value: formatCount(stats.approved), sub: stats.approvedThisWeek > 0 ? `+${formatCount(stats.approvedThisWeek)} this week` : "Visible on widgets" },
                  { label: "Pending review", value: formatCount(stats.pending), sub: stats.pending > 0 ? `${formatCount(stats.pending)} awaiting moderation` : "Queue clear" },
                  { label: "Featured quotes", value: formatCount(stats.featured), sub: `${formatCount(stats.featured)} of ${formatCount(stats.approved)} approved` },
                  { label: "Average rating", value: stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} / 5` : "— / 5", sub: `Across ${formatCount(stats.approved)} published` },
                ].map((m) => (
                  <div key={m.label} className="min-w-0 rounded-[12px] border border-[#171717]/[0.08] bg-white p-5">
                    <div className="truncate text-[12px] leading-[16px] text-[#737373]">{m.label}</div>
                    <div className="mt-2 truncate text-[28px] font-medium leading-none tabular-nums">{m.value}</div>
                    <div className="mt-2 truncate font-mono-code text-[12px] leading-[16px] tabular-nums text-[#737373]">{m.sub}</div>
                  </div>
                ))}
              </section>

              <section className="overflow-hidden rounded-[12px] border border-[#171717]/[0.08] bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-[#171717]/[0.08] px-5 py-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-1">
                    {([
                      ["all", "All", stats.total], ["pending", "Pending", stats.pending],
                      ["approved", "Approved", stats.approved], ["featured", "Featured", stats.featured],
                      ["archived", "Archived", stats.archived],
                    ] as const).map(([id, label, count]) => (
                      <button key={id} type="button" onClick={() => setStatusFilter(id)}
                        className={`inline-flex h-8 items-center gap-2 rounded-[8px] px-3 text-[13px] transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${
                          statusFilter === id ? "bg-[#F4F4F5] font-medium text-[#171717]" : "text-[#525252] hover:bg-[#FAFAFA] hover:text-[#171717]"
                        }`}>
                        <span>{label}</span><span className="font-mono-code text-[12px] tabular-nums text-[#737373]">{formatCount(count)}</span>
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                    <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search" aria-label="Search testimonials" className={`${UI.input} h-10 pl-9 sm:h-8 sm:text-[13px]`} />
                  </div>
                </div>

                {filteredTestimonials.length === 0 ? (
                  <div className="p-12 text-center text-[14px] text-[#737373]">No testimonials match this filter</div>
                ) : (
                  <div className="divide-y divide-[#171717]/[0.08]">
                    {filteredTestimonials.map((item) => {
                      const isEditing = editingId === item.id && editDraft !== null;
                      const dot = item.status === "approved" ? "bg-[#16A34A]" : item.status === "pending" ? "bg-[#D97706]" : "bg-[#A1A1AA]";
                      return (
                        <article key={item.id} className="p-5">
                          {isEditing ? (
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <span className="text-[13px] font-medium">Edit testimonial</span>
                                <button type="button" onClick={() => { setEditingId(null); setEditDraft(null); }} aria-label="Close editor" className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#F4F4F5] hover:text-[#171717] ${UI.focusTight}`}><X size={16} strokeWidth={1.5} /></button>
                              </div>
                              <StarRating rating={editDraft.rating} interactive size={18} onChange={(r) => setEditDraft({ ...editDraft, rating: r })} />
                              <textarea rows={3} value={editDraft.quote} onChange={(e) => setEditDraft({ ...editDraft, quote: e.target.value })} className={`${UI.input} p-3 leading-[22px]`} />
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                {(["authorName", "authorRole", "authorCompany"] as const).map((k, idx) => (
                                  <input key={k} value={editDraft[k]} onChange={(e) => setEditDraft({ ...editDraft, [k]: e.target.value })} placeholder={["Name", "Role", "Company"][idx]} className={compactInput} />
                                ))}
                              </div>
                              <input value={editDraft.tags} onChange={(e) => setEditDraft({ ...editDraft, tags: e.target.value })} placeholder="Tags (comma-separated)" className={compactInput} />
                              <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => { setEditingId(null); setEditDraft(null); }} className={`${UI.btnOutline} h-9 px-4 text-[13px]`}>Cancel</button>
                                <button type="button" onClick={async () => { await patchTestimonial(item.id, editDraft, "Changes saved"); setEditingId(null); setEditDraft(null); }} className={`${UI.btnPrimary} h-9 px-4 text-[13px]`}>Save changes</button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
                              <div className="min-w-0 flex-1 space-y-3">
                                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#737373]">
                                  <span className="inline-flex items-center gap-2 capitalize text-[#525252]"><span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />{item.status}</span>
                                  <span className="text-[#171717]/20">·</span>
                                  <StarRating rating={item.rating} size={16} />
                                  <span className="text-[#171717]/20">·</span>
                                  <span className="font-mono-code tabular-nums">{sourceLabel(item.source)} · {formatShortDate(item.createdAt)}</span>
                                </div>
                                <div className={item.featured ? "min-w-0 border-l-2 border-[#1D4ED8] pl-4" : "min-w-0"}>
                                  <p className="text-[14px] leading-[22px] break-words [overflow-wrap:anywhere]">“{item.quote}”</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                  <AuthorAvatar item={item} size={32} />
                                  <div className="min-w-0 text-[13px]">
                                    <span className="font-medium break-words">{item.authorName}</span>
                                    {(item.authorRole || item.authorCompany) && (
                                      <span className="text-[#525252]">{" · "}{[item.authorRole, item.authorCompany].filter(Boolean).join(", ")}</span>
                                    )}
                                  </div>
                                  {item.tags.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 font-mono-code text-[12px] text-[#737373]">
                                      {item.tags.map((tag) => <span key={tag} className="break-all">#{tag}</span>)}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {item.status !== "approved" ? (
                                  <button type="button" onClick={() => patchTestimonial(item.id, { status: "approved" }, "Approved and live on widgets")} className={`${UI.btnPrimary} h-8 px-3 text-[13px]`}><Check size={16} strokeWidth={1.5} />Approve</button>
                                ) : (
                                  <button type="button" onClick={() => patchTestimonial(item.id, { featured: !item.featured }, item.featured ? "Removed from featured" : "Pinned as featured")}
                                    className={`inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${item.featured ? "border-[#1D4ED8]/30 bg-[#1D4ED8]/[0.06] text-[#1D4ED8]" : "border-[#171717]/[0.12] bg-white text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"}`}>
                                    <Bookmark size={16} strokeWidth={1.5} />{item.featured ? "Featured" : "Feature"}
                                  </button>
                                )}
                                {item.status !== "archived" && (
                                  <button type="button" onClick={() => patchTestimonial(item.id, { status: "archived" }, "Moved to archive")} className={`${UI.btnOutline} h-8 px-3 text-[13px]`}><Archive size={16} strokeWidth={1.5} />Archive</button>
                                )}
                                <button type="button" aria-label="Edit testimonial" onClick={() => { setEditingId(item.id); setEditDraft({ quote: item.quote, authorName: item.authorName, authorRole: item.authorRole, authorCompany: item.authorCompany, rating: item.rating, tags: item.tags.join(", ") }); }}
                                  className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] transition-[transform,background-color,color] duration-150 hover:bg-[#F4F4F5] hover:text-[#171717] active:scale-[0.98] ${UI.focusTight}`}><Pencil size={16} strokeWidth={1.5} /></button>
                                <button type="button" aria-label="Delete testimonial" onClick={() => removeTestimonial(item.id)}
                                  className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] transition-[transform,background-color,color] duration-150 hover:bg-[#FEF2F2] hover:text-[#DC2626] active:scale-[0.98] ${UI.focusTight}`}><Trash2 size={16} strokeWidth={1.5} /></button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === "studio" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 lg:col-span-4">
                <div>
                  <h2 className="text-[15px] font-medium">Display settings</h2>
                  <p className="mt-1 text-[13px] leading-[20px] text-[#525252]">Only approved quotes render in public embeds. Pending and archived items stay excluded.</p>
                </div>

                <Field label="Layout">
                  <div className="grid grid-cols-2 gap-2">
                    {LAYOUT_OPTIONS.map(({ id, label, icon: Icon }) => {
                      const active = studio.layout === id;
                      return (
                        <button key={id} type="button" onClick={() => setStudio({ ...studio, layout: id })}
                          className={`flex h-9 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${active ? "border-[#1D4ED8] bg-[#1D4ED8] text-white" : "border-[#171717]/[0.08] bg-[#FAFAFA] text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"}`}>
                          <Icon size={16} strokeWidth={1.5} className={active ? "text-white" : "text-[#737373]"} /><span className="truncate">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <Field label="Surface">
                  <ThemeToggle compact={false} theme={studio.theme} onChange={(theme) => setStudio({ ...studio, theme })} />
                </Field>

                <Field label="Accent ink">
                  <div className="flex flex-wrap items-center gap-2">
                    {STUDIO_INK_SWATCHES.map((s) => (
                      <button key={s.hex} type="button" onClick={() => setStudio({ ...studio, accent: s.hex })} aria-label={`Set accent to ${s.label}`}
                        className={`inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-[12px] transition-[transform,background-color] duration-150 active:scale-[0.98] ${UI.focusTight} ${studio.accent.toUpperCase() === s.hex ? "border-[#171717]/30 bg-[#F4F4F5] font-medium text-[#171717]" : "border-[#171717]/[0.08] bg-white text-[#525252] hover:bg-[#FAFAFA]"}`}>
                        <span className="h-3 w-3 rounded-[4px]" style={{ backgroundColor: s.hex }} /><span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[12px] text-[#737373]">Custom hex</span>
                    <input type="text" value={studio.accent} onChange={(e) => setStudio({ ...studio, accent: e.target.value })} aria-label="Custom accent hex color" className={`${UI.input} font-mono-code ml-auto h-9 w-28 sm:h-8 sm:text-[12px]`} />
                  </div>
                </Field>

                <div>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-[#737373]">Card radius</span>
                    <span className="font-mono-code tabular-nums">{studio.radius}px</span>
                  </div>
                  <input type="range" min={0} max={24} step={4} value={studio.radius} onChange={(e) => setStudio({ ...studio, radius: Number(e.target.value) })} className="w-full accent-[#1D4ED8]" />
                </div>

                <div className="space-y-3 border-t border-[#171717]/[0.08] pt-5 text-[13px]">
                  {([["showRatings", "Show star ratings"], ["showDates", "Show dates"], ["featuredOnly", "Featured testimonials only"]] as const).map(([key, label]) => (
                    <label key={key} className="flex cursor-pointer items-center justify-between">
                      <span>{label}</span>
                      <input type="checkbox" checked={studio[key]} onChange={(e) => setStudio({ ...studio, [key]: e.target.checked })} className="h-4 w-4 accent-[#1D4ED8]" />
                    </label>
                  ))}
                  <div className="flex items-center justify-between rounded-[8px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-3">
                    <div>
                      <div className="flex items-center gap-2 text-[13px] font-medium"><Lock size={16} strokeWidth={1.5} className="text-[#737373]" />Hide attribution link</div>
                      <div className="mt-1 font-mono-code text-[12px] text-[#737373]">{entitlements.features.remove_badge ? "Unlocked via EE license" : "Cloud Pro or R8_LICENSE_KEY"}</div>
                    </div>
                    <input type="checkbox" disabled={!entitlements.features.remove_badge} checked={effectiveHideBadge} onChange={(e) => setStudio({ ...studio, hideBadge: e.target.checked })} className="h-4 w-4 accent-[#1D4ED8] disabled:opacity-40" />
                  </div>
                </div>
              </div>

              <div className="min-w-0 space-y-4 lg:col-span-8">
                <div className={`rounded-[16px] border p-6 ${studio.theme === "dark" ? "border-[#EDEDED]/[0.08] bg-[#141415]" : "border-[#171717]/[0.08] bg-[#F4F4F5]"}`}>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <span className={`font-mono-code text-[12px] tabular-nums ${studio.theme === "dark" ? "text-[#85858B]" : "text-[#737373]"}`}>
                      Live preview · {pluralize(approvedForStudio.length, "approved quote")}
                    </span>
                    <Link href={embedPath} className={`inline-flex items-center gap-2 text-[13px] font-medium transition-colors duration-150 ${UI.focusTight} ${studio.theme === "dark" ? "text-[#A1A1A6] hover:text-[#EDEDED]" : "text-[#525252] hover:text-[#171717]"}`}>
                      Open /embed/{project.slug}<ExternalLink size={16} strokeWidth={1.5} />
                    </Link>
                  </div>
                  <WallOfLove testimonials={approvedForStudio} layout={studio.layout} theme={studio.theme} accentColor={studio.accent} radius={studio.radius} showRatings={studio.showRatings} showDates={studio.showDates} showBadge={!effectiveHideBadge} projectName={project.name} columns={2} />
                </div>

                <div className="space-y-4 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6">
                  {[
                    { key: "script", title: "Auto-resizing script embed", btn: "Copy script", code: scriptSnippet, primary: true },
                    { key: "iframe", title: "Direct iframe fallback", btn: "Copy iframe", code: iframeSnippet, primary: false },
                  ].map((b) => (
                    <div key={b.key} className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-[14px] font-medium">{b.primary && <Code2 size={16} strokeWidth={1.5} className="text-[#737373]" />}{b.title}</span>
                        <button type="button" onClick={() => copyText(b.code, b.key)} className={`${b.primary ? UI.btnSecondary : UI.btnOutline} h-8 min-w-[116px] px-3 text-[13px]`}>
                          {copiedKey === b.key ? <Check size={16} strokeWidth={1.5} className="text-[#16A34A]" /> : <ClipboardCopy size={16} strokeWidth={1.5} />}
                          {copiedKey === b.key ? "Copied" : b.btn}
                        </button>
                      </div>
                      <pre className="font-mono-code overflow-x-auto rounded-[8px] border border-[#171717]/[0.06] bg-[#FAFAFA] p-4 text-[12px] leading-[20px]">{b.code}</pre>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {tab === "import" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-6 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 lg:col-span-7">
                <div>
                  <h2 className="text-[16px] font-medium">Import from X, LinkedIn, or Product Hunt</h2>
                  <p className="mt-1 text-[13px] leading-[20px] text-[#525252]">Paste a public post URL to fetch metadata via fxtwitter or oEmbed, or complete the fields manually.</p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input type="url" value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder="https://x.com/founder/status/1234567890" className={`${UI.input} h-10 flex-1`} />
                    <button type="button" disabled={importBusy !== null} onClick={() => handleParseSocialUrl()}
                      className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[#171717] px-4 text-[13px] font-medium text-white transition-[transform,background-color] duration-150 hover:bg-[#27272A] active:scale-[0.98] disabled:opacity-50 ${UI.focus}`}>
                      {importBusy === "parse" && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}Fetch post
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#737373]">
                    <span>Try sample:</span>
                    {SAMPLE_LINKS.map((s) => (
                      <button key={s.label} type="button" onClick={() => { setImportUrl(s.url); void handleParseSocialUrl(s.url); }}
                        className={`rounded-[6px] border border-[#171717]/[0.08] bg-[#FAFAFA] px-2 py-1 text-[12px] text-[#525252] transition-[transform,background-color,color] duration-150 hover:bg-[#F4F4F5] hover:text-[#171717] active:scale-[0.98] ${UI.focusTight}`}>{s.label}</button>
                    ))}
                  </div>
                </div>

                {importNote && <div className="rounded-[8px] border border-[#171717]/[0.08] bg-[#FAFAFA] px-4 py-3 text-[13px] text-[#525252]">{importNote}</div>}
                {importError && <div role="alert" className="rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">{importError}</div>}

                <div className="grid grid-cols-1 gap-4 border-t border-[#171717]/[0.08] pt-5 sm:grid-cols-2">
                  <Field label="Source">
                    <select value={importDraft.source} onChange={(e) => setImportDraft({ ...importDraft, source: e.target.value as TestimonialSource })} className={`${UI.input} h-10`}>
                      <option value="x">X</option><option value="linkedin">LinkedIn</option><option value="producthunt">Product Hunt</option><option value="manual">Manual</option>
                    </select>
                  </Field>
                  <Field label="Rating">
                    <div className="pt-1"><StarRating rating={importDraft.rating} interactive size={18} onChange={(r) => setImportDraft({ ...importDraft, rating: r })} /></div>
                  </Field>
                  {([["authorName", "Author name", "Jordan Lee"], ["authorHandle", "Handle", "@jordanlee"], ["authorRole", "Role", "Founder"], ["authorCompany", "Company", "Shipyard"]] as const).map(([key, label, ph]) => (
                    <Field key={key} label={label}>
                      <input value={importDraft[key]} onChange={(e) => setImportDraft({ ...importDraft, [key]: e.target.value })} placeholder={ph} className={`${UI.input} h-10`} />
                    </Field>
                  ))}
                  <Field label="Quote" span2>
                    <textarea rows={4} value={importDraft.quote} onChange={(e) => setImportDraft({ ...importDraft, quote: e.target.value })} placeholder="Paste the customer quote" className={`${UI.input} p-3 leading-[22px]`} />
                  </Field>
                  <Field label="Tags (comma-separated)" span2>
                    <input value={importDraft.tags} onChange={(e) => setImportDraft({ ...importDraft, tags: e.target.value })} placeholder="launch, pricing" className={`${UI.input} h-10`} />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button type="button" disabled={importBusy !== null} onClick={() => handleSaveImport("approved")} className={`${UI.btnPrimary} h-10 px-4 text-[13px]`}><Check size={16} strokeWidth={1.5} />Import and publish</button>
                  <button type="button" disabled={importBusy !== null} onClick={() => handleSaveImport("pending")} className={`${UI.btnSecondary} h-10 px-4 text-[13px]`}>Save to pending</button>
                </div>
              </div>

              <div className="min-w-0 lg:col-span-5">
                <div className="rounded-[16px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-6">
                  <div className="mb-4 text-[12px] text-[#737373]">Imported card preview</div>
                  <TestimonialCard showDates={false} item={{
                    ...importDraft,
                    quote: importDraft.quote || "Paste an X, LinkedIn, or Product Hunt URL to preview how the quote renders on your Wall of Love.",
                    authorName: importDraft.authorName || "Customer name",
                    authorHandle: importDraft.authorHandle || "@handle",
                    featured: false, mediaUrl: "", mediaType: "none", createdAt: "",
                  }} />
                </div>
              </div>
            </section>
          )}

          {tab === "forms" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-4 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-medium">Active forms</h2>
                  <button type="button" onClick={resetFormBuilder} className={`${UI.btnOutline} h-8 px-3 text-[13px] text-[#171717]`}><Plus size={16} strokeWidth={1.5} />New form</button>
                </div>

                {forms.map((form) => {
                  const publicPath = `/collect/${form.slug}`;
                  const key = `form-${form.slug}`;
                  return (
                    <div key={form.id} className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-6">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: normalizeAccent(form.accentColor) }} />
                        <h3 className="min-w-0 break-words text-[15px] font-medium">{form.title.replace(/\.$/, "")}</h3>
                      </div>
                      {form.subtitle && <p className="mt-1 text-[13px] leading-[20px] text-[#525252]">{form.subtitle}</p>}
                      <div className="mt-3 font-mono-code text-[12px] text-[#737373] break-all">
                        {publicPath}{form.prompts.length > 0 && ` · ${pluralize(form.prompts.length, "prompt")} · ${form.allowVideo ? "Video and audio enabled" : "Text only"}`}
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#171717]/[0.08] pt-4">
                        <button type="button" onClick={() => copyText(`${origin}${publicPath}`, key)} className={`${UI.btnSecondary} h-8 min-w-[112px] px-3 text-[13px]`}>
                          <ClipboardCopy size={16} strokeWidth={1.5} className="text-[#737373]" />{copiedKey === key ? "Copied" : "Copy link"}
                        </button>
                        <Link href={publicPath} className={`${UI.btnOutline} h-8 px-3 text-[13px]`}>Open<ExternalLink size={16} strokeWidth={1.5} /></Link>
                        <button type="button" onClick={() => { setEditingFormSlug(form.slug); setFormError(null); setFormDraft({ slug: form.slug, title: form.title, subtitle: form.subtitle, promptsText: form.prompts.join("\n"), thankYouMessage: form.thankYouMessage, accentColor: normalizeAccent(form.accentColor), allowVideo: form.allowVideo }); }} className={`${UI.btnOutline} h-8 px-3 text-[13px]`}><Pencil size={16} strokeWidth={1.5} />Edit</button>
                        {form.slug !== "demo" && (
                          <button type="button" onClick={() => handleDeleteForm(form.slug)} aria-label={`Delete ${form.slug}`} className={`ml-auto inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] transition-[transform,background-color,color] duration-150 hover:bg-[#FEF2F2] hover:text-[#DC2626] active:scale-[0.98] ${UI.focusTight}`}><Trash2 size={16} strokeWidth={1.5} /></button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSaveForm} className="min-w-0 space-y-4 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-medium">{editingFormSlug ? `Edit /collect/${editingFormSlug}` : "Create collection form"}</h3>
                  {editingFormSlug && <button type="button" onClick={resetFormBuilder} className={`text-[13px] text-[#525252] hover:text-[#171717] ${UI.focusTight}`}>New form</button>}
                </div>

                {!editingFormSlug && (
                  <Field label="URL slug">
                    <div className="flex h-10 items-center rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 focus-within:border-[#1D4ED8] focus-within:bg-white">
                      <span className="font-mono-code shrink-0 text-[12px] text-[#737373]">/collect/</span>
                      <input required value={formDraft.slug} onChange={(e) => setFormDraft({ ...formDraft, slug: e.target.value })} placeholder="customers-2026" className="font-mono-code w-full bg-transparent text-[16px] text-[#171717] focus:outline-none sm:text-[13px]" />
                    </div>
                  </Field>
                )}
                <Field label="Headline"><input required value={formDraft.title} onChange={(e) => setFormDraft({ ...formDraft, title: e.target.value })} placeholder="How has our product helped your team?" className={`${UI.input} h-10`} /></Field>
                <Field label="Subtitle"><input value={formDraft.subtitle} onChange={(e) => setFormDraft({ ...formDraft, subtitle: e.target.value })} placeholder="Takes 45 seconds. Specific notes help fellow founders." className={`${UI.input} h-10`} /></Field>
                <Field label="Guided prompt questions (one per line)"><textarea rows={3} value={formDraft.promptsText} onChange={(e) => setFormDraft({ ...formDraft, promptsText: e.target.value })} className={`${UI.input} p-3 leading-[20px]`} /></Field>
                <Field label="Thank-you message"><input value={formDraft.thankYouMessage} onChange={(e) => setFormDraft({ ...formDraft, thankYouMessage: e.target.value })} className={`${UI.input} h-10`} /></Field>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#737373]">Accent</span>
                    {STUDIO_INK_SWATCHES.map((s) => (
                      <button key={s.hex} type="button" aria-label={`Set form accent to ${s.label}`} onClick={() => setFormDraft({ ...formDraft, accentColor: s.hex })} style={{ backgroundColor: s.hex }}
                        className={`h-6 w-6 rounded-[6px] transition-transform duration-150 active:scale-[0.95] ${UI.focusTight} ${formDraft.accentColor.toUpperCase() === s.hex ? "ring-2 ring-[#171717] ring-offset-2" : "opacity-75 hover:opacity-100"}`} />
                    ))}
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[13px]">
                    <input type="checkbox" checked={formDraft.allowVideo} onChange={(e) => setFormDraft({ ...formDraft, allowVideo: e.target.checked })} className="h-4 w-4 accent-[#1D4ED8]" />
                    Allow video and audio clips
                  </label>
                </div>

                {formError && <div role="alert" className="rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">{formError}</div>}

                <button type="submit" disabled={formSaving} className={`${UI.btnPrimary} h-10 w-full px-4 text-[13px]`}>
                  {formSaving && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
                  {editingFormSlug ? "Save form changes" : "Create collection form"}
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
