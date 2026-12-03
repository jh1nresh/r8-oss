"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  ExternalLink,
  FileText,
  GalleryHorizontalEnd,
  Home,
  Inbox,
  LayoutGrid,
  Loader2,
  Lock,
  Moon,
  Pencil,
  Plus,
  Quote,
  Search,
  Share2,
  Sliders,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { EnterpriseEntitlements } from "@ee/index";
import type {
  CollectionForm,
  ModerationStatus,
  Project,
  Testimonial,
  TestimonialSource,
  WidgetLayout,
  WidgetTheme,
} from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { StarRating } from "./StarRating";
import {
  AuthorAvatar,
  WallOfLove,
  formatShortDate,
  sourceLabel,
} from "./WallOfLove";

type DashboardTab = "inbox" | "studio" | "import" | "forms";

interface DashboardClientProps {
  project: Project;
  initialTestimonials: Testimonial[];
  initialForms: CollectionForm[];
  entitlements: EnterpriseEntitlements;
  initialTab?: DashboardTab;
}

const STUDIO_INK_SWATCHES = [
  { label: "Ultramarine", hex: "#1D4ED8" },
  { label: "Graphite", hex: "#171717" },
  { label: "Slate", hex: "#334155" },
];

const TAB_TITLES: Record<DashboardTab, string> = {
  inbox: "Moderation inbox",
  studio: "Widget studio",
  import: "Social import",
  forms: "Collection forms",
};

function normalizeAccent(raw?: string): string {
  if (!raw || raw.toUpperCase() === "#E5482E") return "#1D4ED8";
  return raw;
}

export function DashboardClient({
  project,
  initialTestimonials,
  initialForms,
  entitlements,
  initialTab = "inbox",
}: DashboardClientProps) {
  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [testimonials, setTestimonials] =
    useState<Testimonial[]>(initialTestimonials);
  const [forms, setForms] = useState<CollectionForm[]>(initialForms);
  const [toast, setToast] = useState<string | null>(null);

  // Inbox filters & editing
  const [statusFilter, setStatusFilter] = useState<
    ModerationStatus | "all" | "featured"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    quote: string;
    authorName: string;
    authorRole: string;
    authorCompany: string;
    rating: number;
    tags: string;
  } | null>(null);

  // Widget Studio state
  const [widgetLayout, setWidgetLayout] = useState<WidgetLayout>("masonry");
  const [widgetTheme, setWidgetTheme] = useState<WidgetTheme>("light");
  const [widgetAccent, setWidgetAccent] = useState<string>(
    normalizeAccent(project.accentColor)
  );
  const [widgetRadius, setWidgetRadius] = useState<number>(12);
  const [widgetShowRatings, setWidgetShowRatings] = useState<boolean>(true);
  const [widgetShowDates, setWidgetShowDates] = useState<boolean>(true);
  const [widgetFeaturedOnly, setWidgetFeaturedOnly] = useState<boolean>(false);
  const [widgetHideBadge, setWidgetHideBadge] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Social Import state
  const [importUrl, setImportUrl] = useState("");
  const [importParsing, setImportParsing] = useState(false);
  const [importSaving, setImportSaving] = useState(false);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importDraft, setImportDraft] = useState<{
    source: TestimonialSource;
    sourceUrl: string;
    quote: string;
    authorName: string;
    authorHandle: string;
    authorRole: string;
    authorCompany: string;
    authorAvatarUrl: string;
    rating: number;
    tags: string;
  }>({
    source: "x",
    sourceUrl: "",
    quote: "",
    authorName: "",
    authorHandle: "",
    authorRole: "",
    authorCompany: "",
    authorAvatarUrl: "",
    rating: 5,
    tags: "social-import",
  });

  // Collection Forms editor state
  const [editingFormSlug, setEditingFormSlug] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formDraft, setFormDraft] = useState({
    slug: "",
    title: "",
    subtitle: "",
    promptsText:
      "What problem were you trying to solve?\nWhat results have you seen since switching?",
    thankYouMessage: "Your testimonial has been submitted for review.",
    accentColor: "#1D4ED8",
    allowVideo: true,
  });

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

  // Derived stats
  const stats = useMemo(() => {
    const approved = testimonials.filter((t) => t.status === "approved");
    const pending = testimonials.filter((t) => t.status === "pending");
    const archived = testimonials.filter((t) => t.status === "archived");
    const featured = approved.filter((t) => t.featured);
    const avgRating =
      approved.length > 0
        ? approved.reduce((sum, t) => sum + t.rating, 0) / approved.length
        : 5;

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const approvedThisWeek = approved.filter((t) => {
      const parsed = Date.parse(t.createdAt);
      return Number.isFinite(parsed) && nowMs - parsed <= sevenDaysMs;
    }).length;

    return {
      total: testimonials.length,
      approved: approved.length,
      approvedThisWeek,
      pending: pending.length,
      archived: archived.length,
      featured: featured.length,
      avgRating,
    };
  }, [testimonials]);

  const filteredTestimonials = useMemo(() => {
    return testimonials.filter((t) => {
      if (statusFilter === "featured") {
        if (!t.featured || t.status !== "approved") return false;
      } else if (statusFilter !== "all" && t.status !== statusFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay =
          `${t.quote} ${t.authorName} ${t.authorCompany} ${t.authorRole} ${t.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [testimonials, statusFilter, searchQuery]);

  const approvedForStudio = useMemo(() => {
    return testimonials.filter(
      (t) => t.status === "approved" && (!widgetFeaturedOnly || t.featured)
    );
  }, [testimonials, widgetFeaturedOnly]);

  // ─── Moderation Actions ───────────────────────────────────────────────────
  const patchTestimonial = async (
    id: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    const res = await fetch(`/api/testimonials/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Update failed");
      return;
    }
    setTestimonials((prev) =>
      prev.map((item) => (item.id === id ? data.testimonial : item))
    );
    notify(successMsg);
  };

  const removeTestimonial = async (id: string) => {
    const res = await fetch(`/api/testimonials/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      notify("Failed to delete testimonial");
      return;
    }
    setTestimonials((prev) => prev.filter((item) => item.id !== id));
    notify("Testimonial deleted");
  };

  const startEdit = (item: Testimonial) => {
    setEditingId(item.id);
    setEditDraft({
      quote: item.quote,
      authorName: item.authorName,
      authorRole: item.authorRole,
      authorCompany: item.authorCompany,
      rating: item.rating,
      tags: item.tags.join(", "),
    });
  };

  const saveEdit = async (id: string) => {
    if (!editDraft) return;
    await patchTestimonial(
      id,
      {
        quote: editDraft.quote,
        authorName: editDraft.authorName,
        authorRole: editDraft.authorRole,
        authorCompany: editDraft.authorCompany,
        rating: editDraft.rating,
        tags: editDraft.tags,
      },
      "Changes saved"
    );
    setEditingId(null);
    setEditDraft(null);
  };

  // ─── Social Import Actions ────────────────────────────────────────────────
  const handleParseSocialUrl = async (targetUrl?: string) => {
    const urlToParse = (targetUrl ?? importUrl).trim();
    if (!urlToParse) {
      setImportError("Paste an X, LinkedIn, or Product Hunt URL first");
      return;
    }
    setImportParsing(true);
    setImportError(null);
    setImportNote(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "parse", url: urlToParse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse URL");

      const p = data.preview;
      setImportDraft((prev) => ({
        ...prev,
        source: p.source,
        sourceUrl: p.sourceUrl,
        quote: p.quote || prev.quote,
        authorName: p.authorName || prev.authorName,
        authorHandle: p.authorHandle || prev.authorHandle,
        authorRole: p.authorRole || prev.authorRole,
        authorCompany: p.authorCompany || prev.authorCompany,
        authorAvatarUrl: p.authorAvatarUrl || "",
      }));
      setImportNote(
        p.fetchedLive
          ? "Post content fetched. Review the fields below and save."
          : p.note || "URL verified. Complete the quote below and save."
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Could not parse URL");
    } finally {
      setImportParsing(false);
    }
  };

  const handleSaveImport = async (status: "pending" | "approved") => {
    setImportSaving(true);
    setImportError(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          save: true,
          status,
          ...importDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save testimonial");

      setTestimonials((prev) => [data.testimonial, ...prev]);
      setImportUrl("");
      setImportDraft({
        source: "x",
        sourceUrl: "",
        quote: "",
        authorName: "",
        authorHandle: "",
        authorRole: "",
        authorCompany: "",
        authorAvatarUrl: "",
        rating: 5,
        tags: "social-import",
      });
      setImportNote(null);
      notify(
        status === "approved"
          ? "Imported and published to Wall of Love"
          : "Saved to pending inbox"
      );
      setTab("inbox");
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setImportSaving(false);
    }
  };

  // ─── Collection Form Manager Actions ──────────────────────────────────────
  const openEditForm = (form: CollectionForm) => {
    setEditingFormSlug(form.slug);
    setFormError(null);
    setFormDraft({
      slug: form.slug,
      title: form.title,
      subtitle: form.subtitle,
      promptsText: form.prompts.join("\n"),
      thankYouMessage: form.thankYouMessage,
      accentColor: normalizeAccent(form.accentColor),
      allowVideo: form.allowVideo,
    });
  };

  const resetFormBuilder = () => {
    setEditingFormSlug(null);
    setFormError(null);
    setFormDraft({
      slug: "",
      title: "",
      subtitle: "",
      promptsText:
        "What problem were you trying to solve?\nWhat results have you seen since switching?",
      thankYouMessage: "Your testimonial has been submitted for review.",
      accentColor: "#1D4ED8",
      allowVideo: true,
    });
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSaving(true);
    setFormError(null);

    const prompts = formDraft.promptsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      if (editingFormSlug) {
        const res = await fetch(
          `/api/forms/${encodeURIComponent(editingFormSlug)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: formDraft.title,
              subtitle: formDraft.subtitle,
              prompts,
              thankYouMessage: formDraft.thankYouMessage,
              accentColor: formDraft.accentColor,
              allowVideo: formDraft.allowVideo,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update form");
        setForms((prev) =>
          prev.map((f) => (f.slug === editingFormSlug ? data.form : f))
        );
        notify("Collection form updated");
        resetFormBuilder();
      } else {
        const res = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: project.id,
            slug: formDraft.slug,
            title: formDraft.title,
            subtitle: formDraft.subtitle,
            prompts,
            thankYouMessage: formDraft.thankYouMessage,
            accentColor: formDraft.accentColor,
            allowVideo: formDraft.allowVideo,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to create form");
        setForms((prev) => [data.form, ...prev]);
        notify(`Created /collect/${data.form.slug}`);
        resetFormBuilder();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Form save failed");
    } finally {
      setFormSaving(false);
    }
  };

  const handleDeleteForm = async (slug: string) => {
    const res = await fetch(`/api/forms/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      notify("Failed to delete form");
      return;
    }
    setForms((prev) => prev.filter((f) => f.slug !== slug));
    if (editingFormSlug === slug) resetFormBuilder();
    notify(`Deleted /collect/${slug}`);
  };

  // Embed Snippets
  const effectiveHideBadge =
    entitlements.features.remove_badge && widgetHideBadge;
  const originPlaceholder =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3102";

  const scriptSnippet = `<script src="${originPlaceholder}/widget.js" data-project="${project.slug}" data-layout="${widgetLayout}" data-theme="${widgetTheme}" data-accent="${widgetAccent}" data-radius="${widgetRadius}" data-ratings="${widgetShowRatings}" data-dates="${widgetShowDates}"${
    widgetFeaturedOnly ? ' data-featured="true"' : ""
  }${effectiveHideBadge ? ' data-hide-badge="true"' : ""} async></script>`;

  const embedPath = `/embed/${project.slug}?layout=${widgetLayout}&theme=${widgetTheme}&accent=${encodeURIComponent(
    widgetAccent
  )}&radius=${widgetRadius}&ratings=${widgetShowRatings}&dates=${widgetShowDates}&featured=${widgetFeaturedOnly}&hideBadge=${effectiveHideBadge}`;

  const iframeSnippet = `<iframe src="${originPlaceholder}${embedPath}" width="100%" height="560" frameborder="0" loading="lazy" title="Wall of Love powered by r8"></iframe>`;

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: typeof Inbox;
    count?: number;
  }[] = [
    {
      id: "inbox",
      label: "Inbox",
      icon: Inbox,
      count: stats.pending > 0 ? stats.pending : undefined,
    },
    { id: "studio", label: "Widget studio", icon: Sliders },
    { id: "import", label: "Social import", icon: Share2 },
    { id: "forms", label: "Forms", icon: FileText, count: forms.length },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#171717] lg:flex">
      {/* 248px Left App Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-[#171717]/[0.08] bg-[#FAFAFA] lg:sticky lg:top-0 lg:h-screen lg:w-[248px] lg:border-b-0 lg:border-r">
        {/* Brand Row */}
        <div className="flex h-16 items-center justify-between border-b border-[#171717]/[0.08] px-4">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark size={24} />
            <span className="text-[16px] font-medium leading-none text-[#171717]">
              r8
            </span>
          </Link>
          <span className="font-mono-code text-[12px] text-[#737373]">
            {project.slug}
          </span>
        </div>

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="px-2 pb-2 text-[12px] text-[#737373]">Workspace</div>
          <nav
            className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
            role="tablist"
            aria-label="Dashboard sections"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`flex h-9 shrink-0 items-center justify-between gap-2 rounded-[8px] px-2 text-[14px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    active
                      ? "border border-[#171717]/[0.08] bg-white font-medium text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                      : "border border-transparent text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      <Icon
                        size={16}
                        strokeWidth={1.5}
                        className={active ? "text-[#171717]" : "text-[#737373]"}
                      />
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Secondary Public Views */}
          <div className="mt-6 hidden px-2 pb-2 text-[12px] text-[#737373] lg:block">
            Public views
          </div>
          <div className="hidden flex-col gap-1 lg:flex">
            <Link
              href="/collect/demo"
              className="flex h-9 items-center justify-between rounded-[8px] px-2 text-[14px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
            >
              <span className="flex items-center gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  <ExternalLink size={16} strokeWidth={1.5} className="text-[#737373]" />
                </span>
                <span>Collection form</span>
              </span>
            </Link>
            <Link
              href={embedPath}
              className="flex h-9 items-center justify-between rounded-[8px] px-2 text-[14px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
            >
              <span className="flex items-center gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  <Code2 size={16} strokeWidth={1.5} className="text-[#737373]" />
                </span>
                <span>Standalone embed</span>
              </span>
            </Link>
            <Link
              href="/"
              className="flex h-9 items-center justify-between rounded-[8px] px-2 text-[14px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
            >
              <span className="flex items-center gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  <Home size={16} strokeWidth={1.5} className="text-[#737373]" />
                </span>
                <span>Landing page</span>
              </span>
            </Link>
          </div>
        </div>

        {/* Quiet License Footer */}
        <div className="hidden border-t border-[#171717]/[0.08] px-4 py-3 lg:block">
          <div className="font-mono-code text-[12px] text-[#737373]">
            {entitlements.tier === "community" ? "Community" : entitlements.tier} ·
            AGPL-3.0
          </div>
        </div>
      </aside>

      {/* Fluid Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#171717]/[0.08] bg-[#FAFAFA]/95 px-6 backdrop-blur-sm lg:px-8">
          <h1 className="text-[18px] font-medium leading-[24px] text-[#171717]">
            {TAB_TITLES[tab]}
          </h1>

          <div className="flex items-center gap-3">
            <Link
              href="/collect/demo"
              className="hidden text-[13px] text-[#525252] transition-colors duration-150 hover:text-[#171717] sm:inline-block"
            >
              Open form
            </Link>
            <button
              type="button"
              onClick={() => copyText(scriptSnippet, "header-script")}
              className="inline-flex h-[34px] items-center gap-2 rounded-[8px] bg-[#1D4ED8] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              {copiedKey === "header-script" ? (
                <Check size={16} strokeWidth={1.5} />
              ) : (
                <ClipboardCopy size={16} strokeWidth={1.5} />
              )}
              {copiedKey === "header-script" ? "Copied" : "Copy embed"}
            </button>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-[8px] bg-[#171717] px-4 py-3 text-[13px] font-medium text-[#FAFAFA] shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
            <CheckCircle2 size={16} strokeWidth={1.5} className="text-[#4CC38A]" />
            {toast}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-6 lg:p-8">
          {/* ─── TAB 1: MODERATION INBOX ─────────────────────────────────────── */}
          {tab === "inbox" && (
            <div className="space-y-6">
              {/* Compact Numbers-Only Stat Cards */}
              <section
                aria-label="Workspace metrics"
                className="grid grid-cols-2 gap-4 lg:grid-cols-4"
              >
                {[
                  {
                    label: "Approved live",
                    value: String(stats.approved),
                    comparison:
                      stats.approvedThisWeek > 0
                        ? `+${stats.approvedThisWeek} this week`
                        : "Visible on widgets",
                  },
                  {
                    label: "Pending review",
                    value: String(stats.pending),
                    comparison:
                      stats.pending > 0
                        ? `${stats.pending} awaiting moderation`
                        : "Queue clear",
                  },
                  {
                    label: "Featured quotes",
                    value: String(stats.featured),
                    comparison: `${stats.featured} of ${stats.approved} approved`,
                  },
                  {
                    label: "Average rating",
                    value: `${stats.avgRating.toFixed(1)} / 5`,
                    comparison: `Across ${stats.approved} published`,
                  },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-5"
                  >
                    <div className="text-[12px] leading-[16px] text-[#737373]">
                      {metric.label}
                    </div>
                    <div className="mt-2 text-[28px] font-medium leading-none tabular-nums text-[#171717]">
                      {metric.value}
                    </div>
                    <div className="mt-2 font-mono-code text-[12px] leading-[16px] tabular-nums text-[#737373]">
                      {metric.comparison}
                    </div>
                  </div>
                ))}
              </section>

              {/* Moderation Queue Container */}
              <section className="overflow-hidden rounded-[12px] border border-[#171717]/[0.08] bg-white">
                {/* Filter & Search Toolbar */}
                <div className="flex flex-col justify-between gap-3 border-b border-[#171717]/[0.08] px-5 py-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: "all", label: "All", count: stats.total },
                        { id: "pending", label: "Pending", count: stats.pending },
                        { id: "approved", label: "Approved", count: stats.approved },
                        { id: "featured", label: "Featured", count: stats.featured },
                        { id: "archived", label: "Archived", count: stats.archived },
                      ] as const
                    ).map((f) => {
                      const active = statusFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStatusFilter(f.id)}
                          className={`inline-flex h-8 items-center gap-2 rounded-[8px] px-3 text-[13px] transition-colors duration-150 ${
                            active
                              ? "bg-[#F4F4F5] font-medium text-[#171717]"
                              : "text-[#525252] hover:bg-[#FAFAFA] hover:text-[#171717]"
                          }`}
                        >
                          <span>{f.label}</span>
                          <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">
                            {f.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      size={16}
                      strokeWidth={1.5}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search"
                      aria-label="Search testimonials"
                      className="h-8 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] pl-9 pr-3 text-[13px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Moderation List */}
                {filteredTestimonials.length === 0 ? (
                  <div className="p-12 text-center text-[14px] text-[#737373]">
                    No testimonials match this filter
                  </div>
                ) : (
                  <div className="divide-y divide-[#171717]/[0.08]">
                    {filteredTestimonials.map((item) => {
                      const isEditing =
                        editingId === item.id && editDraft !== null;
                      const dotColor =
                        item.status === "approved"
                          ? "bg-[#16A34A]"
                          : item.status === "pending"
                          ? "bg-[#D97706]"
                          : "bg-[#A1A1AA]";
                      const statusText =
                        item.status === "approved"
                          ? "Approved"
                          : item.status === "pending"
                          ? "Pending"
                          : "Archived";

                      return (
                        <article key={item.id} className="p-5">
                          {isEditing ? (
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <span className="text-[13px] font-medium text-[#171717]">
                                  Edit testimonial
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(null);
                                    setEditDraft(null);
                                  }}
                                  aria-label="Close editor"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#F4F4F5] hover:text-[#171717]"
                                >
                                  <X size={16} strokeWidth={1.5} />
                                </button>
                              </div>

                              <StarRating
                                rating={editDraft.rating}
                                interactive
                                size={18}
                                onChange={(r) =>
                                  setEditDraft({ ...editDraft, rating: r })
                                }
                              />

                              <textarea
                                rows={3}
                                value={editDraft.quote}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    quote: e.target.value,
                                  })
                                }
                                className="w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] p-3 text-[14px] leading-[22px] text-[#171717] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                              />

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  value={editDraft.authorName}
                                  onChange={(e) =>
                                    setEditDraft({
                                      ...editDraft,
                                      authorName: e.target.value,
                                    })
                                  }
                                  placeholder="Name"
                                  className="h-9 rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                                />
                                <input
                                  value={editDraft.authorRole}
                                  onChange={(e) =>
                                    setEditDraft({
                                      ...editDraft,
                                      authorRole: e.target.value,
                                    })
                                  }
                                  placeholder="Role"
                                  className="h-9 rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                                />
                                <input
                                  value={editDraft.authorCompany}
                                  onChange={(e) =>
                                    setEditDraft({
                                      ...editDraft,
                                      authorCompany: e.target.value,
                                    })
                                  }
                                  placeholder="Company"
                                  className="h-9 rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                                />
                              </div>

                              <input
                                value={editDraft.tags}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    tags: e.target.value,
                                  })
                                }
                                placeholder="Tags (comma-separated)"
                                className="h-9 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                              />

                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(null);
                                    setEditDraft(null);
                                  }}
                                  className="inline-flex h-9 items-center rounded-[8px] border border-[#171717]/[0.12] bg-white px-4 text-[13px] font-medium text-[#525252] hover:bg-[#F4F4F5]"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => saveEdit(item.id)}
                                  className="inline-flex h-9 items-center rounded-[8px] bg-[#1D4ED8] px-4 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
                                >
                                  Save changes
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
                              {/* Quote & Author */}
                              <div className="min-w-0 flex-1 space-y-3">
                                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#737373]">
                                  <span className="inline-flex items-center gap-2 text-[#525252]">
                                    <span
                                      className={`h-2 w-2 rounded-full ${dotColor}`}
                                    />
                                    {statusText}
                                  </span>
                                  <span className="text-[#171717]/20">·</span>
                                  <StarRating rating={item.rating} size={16} />
                                  <span className="text-[#171717]/20">·</span>
                                  <span className="font-mono-code tabular-nums">
                                    {sourceLabel(item.source)} ·{" "}
                                    {formatShortDate(item.createdAt)}
                                  </span>
                                </div>

                                <div
                                  className={
                                    item.featured
                                      ? "border-l-2 border-[#1D4ED8] pl-4"
                                      : ""
                                  }
                                >
                                  <p className="text-[14px] leading-[22px] text-[#171717]">
                                    “{item.quote}”
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                  <AuthorAvatar item={item} size={32} />
                                  <div className="text-[13px]">
                                    <span className="font-medium text-[#171717]">
                                      {item.authorName}
                                    </span>
                                    {(item.authorRole || item.authorCompany) && (
                                      <span className="text-[#525252]">
                                        {" · "}
                                        {[item.authorRole, item.authorCompany]
                                          .filter(Boolean)
                                          .join(", ")}
                                      </span>
                                    )}
                                  </div>
                                  {item.tags.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 font-mono-code text-[12px] text-[#737373]">
                                      {item.tags.map((tag) => (
                                        <span key={tag}>#{tag}</span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Aligned Row Actions */}
                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {item.status !== "approved" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchTestimonial(
                                        item.id,
                                        { status: "approved" },
                                        "Approved and live on widgets"
                                      )
                                    }
                                    className="inline-flex h-8 items-center gap-2 rounded-[8px] bg-[#1D4ED8] px-3 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98]"
                                  >
                                    <Check size={16} strokeWidth={1.5} />
                                    Approve
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchTestimonial(
                                        item.id,
                                        { featured: !item.featured },
                                        item.featured
                                          ? "Removed from featured"
                                          : "Pinned as featured"
                                      )
                                    }
                                    className={`inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-medium transition-colors duration-150 ${
                                      item.featured
                                        ? "border-[#1D4ED8]/30 bg-[#1D4ED8]/[0.06] text-[#1D4ED8]"
                                        : "border-[#171717]/[0.12] bg-white text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                                    }`}
                                  >
                                    <Bookmark size={16} strokeWidth={1.5} />
                                    {item.featured ? "Featured" : "Feature"}
                                  </button>
                                )}

                                {item.status !== "archived" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchTestimonial(
                                        item.id,
                                        { status: "archived" },
                                        "Moved to archive"
                                      )
                                    }
                                    className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-3 text-[13px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
                                  >
                                    <Archive size={16} strokeWidth={1.5} />
                                    Archive
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => startEdit(item)}
                                  aria-label="Edit testimonial"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
                                >
                                  <Pencil size={16} strokeWidth={1.5} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeTestimonial(item.id)}
                                  aria-label="Delete testimonial"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] transition-colors duration-150 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                                >
                                  <Trash2 size={16} strokeWidth={1.5} />
                                </button>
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

          {/* ─── TAB 2: WIDGET STUDIO ────────────────────────────────────────── */}
          {tab === "studio" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Quiet Controls Rail */}
              <div className="space-y-6 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 lg:col-span-4">
                <div>
                  <h2 className="text-[15px] font-medium text-[#171717]">
                    Display settings
                  </h2>
                  <p className="mt-1 text-[13px] leading-[20px] text-[#525252]">
                    Only approved quotes render in public embeds. Pending and archived
                    items stay excluded.
                  </p>
                </div>

                {/* Layout */}
                <div>
                  <label className="mb-2 block text-[12px] text-[#737373]">
                    Layout
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: "masonry", label: "Masonry", icon: LayoutGrid },
                        {
                          id: "marquee",
                          label: "Marquee",
                          icon: GalleryHorizontalEnd,
                        },
                        { id: "carousel", label: "Spotlight", icon: Quote },
                        { id: "badge", label: "Compact badge", icon: Award },
                      ] as const
                    ).map((l) => {
                      const Icon = l.icon;
                      const active = widgetLayout === l.id;
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setWidgetLayout(l.id)}
                          className={`flex h-9 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-medium transition-colors duration-150 ${
                            active
                              ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                              : "border-[#171717]/[0.08] bg-[#FAFAFA] text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                          }`}
                        >
                          <Icon
                            size={16}
                            strokeWidth={1.5}
                            className={active ? "text-white" : "text-[#737373]"}
                          />
                          <span className="truncate">{l.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Surface Theme */}
                <div>
                  <label className="mb-2 block text-[12px] text-[#737373]">
                    Surface
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWidgetTheme("light")}
                      className={`inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[13px] font-medium transition-colors duration-150 ${
                        widgetTheme === "light"
                          ? "border-[#171717]/20 bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                          : "border-[#171717]/[0.08] bg-[#FAFAFA] text-[#525252] hover:text-[#171717]"
                      }`}
                    >
                      <Sun size={16} strokeWidth={1.5} />
                      Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setWidgetTheme("dark")}
                      className={`inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border text-[13px] font-medium transition-colors duration-150 ${
                        widgetTheme === "dark"
                          ? "border-[#171717] bg-[#171717] text-white"
                          : "border-[#171717]/[0.08] bg-[#FAFAFA] text-[#525252] hover:text-[#171717]"
                      }`}
                    >
                      <Moon size={16} strokeWidth={1.5} />
                      Dark
                    </button>
                  </div>
                </div>

                {/* Restrained Accent Ink */}
                <div>
                  <label className="mb-2 block text-[12px] text-[#737373]">
                    Accent ink
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {STUDIO_INK_SWATCHES.map((swatch) => {
                      const active =
                        widgetAccent.toUpperCase() === swatch.hex.toUpperCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => setWidgetAccent(swatch.hex)}
                          aria-label={`Set accent to ${swatch.label}`}
                          className={`inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-[12px] transition-colors duration-150 ${
                            active
                              ? "border-[#171717]/30 bg-[#F4F4F5] font-medium text-[#171717]"
                              : "border-[#171717]/[0.08] bg-white text-[#525252] hover:bg-[#FAFAFA]"
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-[4px]"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <span>{swatch.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[12px] text-[#737373]">Custom hex</span>
                    <input
                      type="text"
                      value={widgetAccent}
                      onChange={(e) => setWidgetAccent(e.target.value)}
                      aria-label="Custom accent hex color"
                      className="font-mono-code ml-auto h-8 w-28 rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[12px] text-[#171717] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Corner Radius */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-[#737373]">Card radius</span>
                    <span className="font-mono-code tabular-nums text-[#171717]">
                      {widgetRadius}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={4}
                    value={widgetRadius}
                    onChange={(e) => setWidgetRadius(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8]"
                  />
                </div>

                {/* Display Toggles */}
                <div className="space-y-3 border-t border-[#171717]/[0.08] pt-5 text-[13px]">
                  {[
                    {
                      label: "Show star ratings",
                      checked: widgetShowRatings,
                      onChange: setWidgetShowRatings,
                    },
                    {
                      label: "Show dates",
                      checked: widgetShowDates,
                      onChange: setWidgetShowDates,
                    },
                    {
                      label: "Featured testimonials only",
                      checked: widgetFeaturedOnly,
                      onChange: setWidgetFeaturedOnly,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className="flex cursor-pointer items-center justify-between text-[#171717]"
                    >
                      <span>{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={opt.checked}
                        onChange={(e) => opt.onChange(e.target.checked)}
                        className="h-4 w-4 accent-[#1D4ED8]"
                      />
                    </label>
                  ))}

                  <div className="flex items-center justify-between rounded-[8px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-3">
                    <div>
                      <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717]">
                        <Lock size={16} strokeWidth={1.5} className="text-[#737373]" />
                        Hide attribution link
                      </div>
                      <div className="mt-1 font-mono-code text-[12px] text-[#737373]">
                        {entitlements.features.remove_badge
                          ? "Unlocked via EE license"
                          : "Cloud Pro or R8_LICENSE_KEY"}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      disabled={!entitlements.features.remove_badge}
                      checked={effectiveHideBadge}
                      onChange={(e) => setWidgetHideBadge(e.target.checked)}
                      className="h-4 w-4 accent-[#1D4ED8] disabled:opacity-40"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview + Embed Code Column */}
              <div className="space-y-4 lg:col-span-8">
                <div
                  className={`rounded-[16px] border p-6 ${
                    widgetTheme === "dark"
                      ? "border-[#EDEDED]/[0.08] bg-[#141415]"
                      : "border-[#171717]/[0.08] bg-[#F4F4F5]"
                  }`}
                >
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <span
                      className={`font-mono-code text-[12px] tabular-nums ${
                        widgetTheme === "dark" ? "text-[#85858B]" : "text-[#737373]"
                      }`}
                    >
                      Live preview · {approvedForStudio.length} approved quotes
                    </span>
                    <Link
                      href={embedPath}
                      className={`inline-flex items-center gap-2 text-[13px] font-medium transition-colors duration-150 ${
                        widgetTheme === "dark"
                          ? "text-[#A1A1A6] hover:text-[#EDEDED]"
                          : "text-[#525252] hover:text-[#171717]"
                      }`}
                    >
                      Open /embed/{project.slug}
                      <ExternalLink size={16} strokeWidth={1.5} />
                    </Link>
                  </div>

                  <WallOfLove
                    testimonials={approvedForStudio}
                    layout={widgetLayout}
                    theme={widgetTheme}
                    accentColor={widgetAccent}
                    radius={widgetRadius}
                    showRatings={widgetShowRatings}
                    showDates={widgetShowDates}
                    showBadge={!effectiveHideBadge}
                    projectName={project.name}
                    columns={2}
                  />
                </div>

                {/* Embed Code Box */}
                <div className="space-y-4 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Code2 size={16} strokeWidth={1.5} className="text-[#737373]" />
                      <span className="text-[14px] font-medium text-[#171717]">
                        Auto-resizing script embed
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(scriptSnippet, "script")}
                      className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-[#F4F4F5] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#E4E4E7]"
                    >
                      {copiedKey === "script" ? (
                        <Check size={16} strokeWidth={1.5} className="text-[#16A34A]" />
                      ) : (
                        <ClipboardCopy size={16} strokeWidth={1.5} className="text-[#525252]" />
                      )}
                      {copiedKey === "script" ? "Copied" : "Copy script"}
                    </button>
                  </div>
                  <pre className="font-mono-code overflow-x-auto rounded-[8px] border border-[#171717]/[0.06] bg-[#FAFAFA] p-4 text-[12px] leading-[20px] text-[#171717]">
                    {scriptSnippet}
                  </pre>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[13px] text-[#525252]">
                      Direct iframe fallback
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(iframeSnippet, "iframe")}
                      className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-3 text-[13px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
                    >
                      {copiedKey === "iframe" ? (
                        <Check size={16} strokeWidth={1.5} className="text-[#16A34A]" />
                      ) : (
                        <ClipboardCopy size={16} strokeWidth={1.5} />
                      )}
                      {copiedKey === "iframe" ? "Copied" : "Copy iframe"}
                    </button>
                  </div>
                  <pre className="font-mono-code overflow-x-auto rounded-[8px] border border-[#171717]/[0.06] bg-[#FAFAFA] p-4 text-[12px] leading-[20px] text-[#525252]">
                    {iframeSnippet}
                  </pre>
                </div>
              </div>
            </section>
          )}

          {/* ─── TAB 3: SOCIAL IMPORT ────────────────────────────────────────── */}
          {tab === "import" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 lg:col-span-7">
                <div>
                  <h2 className="text-[16px] font-medium text-[#171717]">
                    Import from X, LinkedIn, or Product Hunt
                  </h2>
                  <p className="mt-1 text-[13px] leading-[20px] text-[#525252]">
                    Paste a public post URL to fetch metadata via fxtwitter or oEmbed,
                    or complete the fields manually.
                  </p>
                </div>

                {/* URL Fetch Bar */}
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      value={importUrl}
                      onChange={(e) => setImportUrl(e.target.value)}
                      placeholder="https://x.com/founder/status/1234567890"
                      className="h-10 flex-1 rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[14px] text-[#171717] placeholder:text-[#737373] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={importParsing}
                      onClick={() => handleParseSocialUrl()}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-[#171717] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#27272A] disabled:opacity-50"
                    >
                      {importParsing && (
                        <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                      )}
                      Fetch post
                    </button>
                  </div>

                  {/* Quick Sample Links */}
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#737373]">
                    <span>Try sample:</span>
                    {[
                      {
                        label: "X post",
                        url: "https://x.com/rauchg/status/1890000000001",
                      },
                      {
                        label: "LinkedIn",
                        url: "https://www.linkedin.com/posts/alex-rivera-saas-wall-of-love",
                      },
                      {
                        label: "Product Hunt",
                        url: "https://www.producthunt.com/posts/r8-open-source-testimonials",
                      },
                    ].map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setImportUrl(s.url);
                          handleParseSocialUrl(s.url);
                        }}
                        className="rounded-[6px] border border-[#171717]/[0.08] bg-[#FAFAFA] px-2 py-1 text-[12px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {importNote && (
                  <div className="rounded-[8px] border border-[#171717]/[0.08] bg-[#FAFAFA] px-4 py-3 text-[13px] text-[#525252]">
                    {importNote}
                  </div>
                )}

                {importError && (
                  <div className="rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">
                    {importError}
                  </div>
                )}

                {/* Structured Editor */}
                <div className="grid grid-cols-1 gap-4 border-t border-[#171717]/[0.08] pt-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Source
                    </label>
                    <select
                      value={importDraft.source}
                      onChange={(e) =>
                        setImportDraft({
                          ...importDraft,
                          source: e.target.value as TestimonialSource,
                        })
                      }
                      className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] text-[#171717] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    >
                      <option value="x">X</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="producthunt">Product Hunt</option>
                      <option value="manual">Manual</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Rating
                    </label>
                    <div className="pt-1">
                      <StarRating
                        rating={importDraft.rating}
                        interactive
                        size={18}
                        onChange={(r) =>
                          setImportDraft({ ...importDraft, rating: r })
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Author name
                    </label>
                    <input
                      value={importDraft.authorName}
                      onChange={(e) =>
                        setImportDraft({
                          ...importDraft,
                          authorName: e.target.value,
                        })
                      }
                      placeholder="Jordan Lee"
                      className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Handle
                    </label>
                    <input
                      value={importDraft.authorHandle}
                      onChange={(e) =>
                        setImportDraft({
                          ...importDraft,
                          authorHandle: e.target.value,
                        })
                      }
                      placeholder="@jordanlee"
                      className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Role
                    </label>
                    <input
                      value={importDraft.authorRole}
                      onChange={(e) =>
                        setImportDraft({
                          ...importDraft,
                          authorRole: e.target.value,
                        })
                      }
                      placeholder="Founder"
                      className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Company
                    </label>
                    <input
                      value={importDraft.authorCompany}
                      onChange={(e) =>
                        setImportDraft({
                          ...importDraft,
                          authorCompany: e.target.value,
                        })
                      }
                      placeholder="Shipyard"
                      className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Quote
                    </label>
                    <textarea
                      rows={4}
                      value={importDraft.quote}
                      onChange={(e) =>
                        setImportDraft({ ...importDraft, quote: e.target.value })
                      }
                      placeholder="Paste the customer quote"
                      className="w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] p-3 text-[14px] leading-[22px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      Tags (comma-separated)
                    </label>
                    <input
                      value={importDraft.tags}
                      onChange={(e) =>
                        setImportDraft({ ...importDraft, tags: e.target.value })
                      }
                      placeholder="launch, pricing"
                      className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={importSaving}
                    onClick={() => handleSaveImport("approved")}
                    className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#1D4ED8] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98] disabled:opacity-50"
                  >
                    <Check size={16} strokeWidth={1.5} />
                    Import and publish
                  </button>
                  <button
                    type="button"
                    disabled={importSaving}
                    onClick={() => handleSaveImport("pending")}
                    className="inline-flex h-10 items-center rounded-[8px] border border-[#171717]/[0.12] bg-[#F4F4F5] px-4 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#E4E4E7] disabled:opacity-50"
                  >
                    Save to pending
                  </button>
                </div>
              </div>

              {/* Live Card Preview */}
              <div className="lg:col-span-5">
                <div className="rounded-[16px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-6">
                  <div className="mb-4 text-[12px] text-[#737373]">
                    Imported card preview
                  </div>
                  <article className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                    <div className="mb-4 flex items-center justify-between">
                      <StarRating rating={importDraft.rating} size={16} />
                    </div>
                    <p className="text-[15px] leading-[1.6] text-[#171717]">
                      “
                      {importDraft.quote ||
                        "Paste an X, LinkedIn, or Product Hunt URL to preview how the quote renders on your Wall of Love."}
                      ”
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#171717]/[0.08] pt-4">
                      <div>
                        <div className="text-[14px] font-medium text-[#171717]">
                          {importDraft.authorName || "Customer name"}
                        </div>
                        <div className="text-[13px] text-[#525252]">
                          {[
                            importDraft.authorRole,
                            importDraft.authorCompany,
                            importDraft.authorHandle,
                          ]
                            .filter(Boolean)
                            .join(", ") || "@handle"}
                        </div>
                      </div>
                      <span className="font-mono-code text-[12px] text-[#737373]">
                        {sourceLabel(importDraft.source)}
                      </span>
                    </div>
                  </article>
                </div>
              </div>
            </section>
          )}

          {/* ─── TAB 4: COLLECTION FORMS MANAGER ─────────────────────────────── */}
          {tab === "forms" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Existing Forms List */}
              <div className="space-y-4 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-medium text-[#171717]">
                    Active forms
                  </h2>
                  <button
                    type="button"
                    onClick={resetFormBuilder}
                    className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#F4F4F5]"
                  >
                    <Plus size={16} strokeWidth={1.5} />
                    New form
                  </button>
                </div>

                {forms.map((form) => {
                  const publicPath = `/collect/${form.slug}`;
                  const fullUrl = `${originPlaceholder}${publicPath}`;
                  return (
                    <div
                      key={form.id}
                      className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{
                                backgroundColor: normalizeAccent(form.accentColor),
                              }}
                            />
                            <h3 className="text-[15px] font-medium text-[#171717]">
                              {form.title.replace(/\.$/, "")}
                            </h3>
                          </div>
                          <p className="mt-1 text-[13px] leading-[20px] text-[#525252]">
                            {form.subtitle}
                          </p>
                          <div className="mt-3 font-mono-code text-[12px] text-[#737373]">
                            {publicPath}
                            {form.prompts.length > 0 && (
                              <span>
                                {" · "}
                                {form.prompts.length} prompt
                                {form.prompts.length > 1 ? "s" : ""}
                                {" · "}
                                {form.allowVideo
                                  ? "Video and audio enabled"
                                  : "Text only"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#171717]/[0.08] pt-4">
                        <button
                          type="button"
                          onClick={() => copyText(fullUrl, `form-${form.slug}`)}
                          className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#F4F4F5]"
                        >
                          <ClipboardCopy
                            size={16}
                            strokeWidth={1.5}
                            className="text-[#737373]"
                          />
                          {copiedKey === `form-${form.slug}`
                            ? "Copied"
                            : "Copy link"}
                        </button>
                        <Link
                          href={publicPath}
                          className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-3 text-[13px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
                        >
                          Open
                          <ExternalLink size={16} strokeWidth={1.5} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditForm(form)}
                          className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-3 text-[13px] text-[#525252] transition-colors duration-150 hover:bg-[#F4F4F5] hover:text-[#171717]"
                        >
                          <Pencil size={16} strokeWidth={1.5} />
                          Edit
                        </button>
                        {form.slug !== "demo" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteForm(form.slug)}
                            className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] transition-colors duration-150 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            aria-label={`Delete ${form.slug}`}
                          >
                            <Trash2 size={16} strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create / Edit Form Builder */}
              <form
                onSubmit={handleSaveForm}
                className="space-y-4 rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 lg:col-span-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-medium text-[#171717]">
                    {editingFormSlug
                      ? `Edit /collect/${editingFormSlug}`
                      : "Create collection form"}
                  </h3>
                  {editingFormSlug && (
                    <button
                      type="button"
                      onClick={resetFormBuilder}
                      className="text-[13px] text-[#525252] hover:text-[#171717]"
                    >
                      New form
                    </button>
                  )}
                </div>

                {!editingFormSlug && (
                  <div>
                    <label className="mb-2 block text-[12px] text-[#525252]">
                      URL slug
                    </label>
                    <div className="flex h-10 items-center rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 focus-within:border-[#1D4ED8] focus-within:bg-white">
                      <span className="font-mono-code text-[12px] text-[#737373]">
                        /collect/
                      </span>
                      <input
                        required
                        value={formDraft.slug}
                        onChange={(e) =>
                          setFormDraft({ ...formDraft, slug: e.target.value })
                        }
                        placeholder="customers-2026"
                        className="font-mono-code w-full bg-transparent text-[13px] text-[#171717] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-[12px] text-[#525252]">
                    Headline
                  </label>
                  <input
                    required
                    value={formDraft.title}
                    onChange={(e) =>
                      setFormDraft({ ...formDraft, title: e.target.value })
                    }
                    placeholder="How has our product helped your team?"
                    className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] text-[#525252]">
                    Subtitle
                  </label>
                  <input
                    value={formDraft.subtitle}
                    onChange={(e) =>
                      setFormDraft({ ...formDraft, subtitle: e.target.value })
                    }
                    placeholder="Takes 45 seconds. Specific notes help fellow founders."
                    className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] text-[#525252]">
                    Guided prompt questions (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={formDraft.promptsText}
                    onChange={(e) =>
                      setFormDraft({
                        ...formDraft,
                        promptsText: e.target.value,
                      })
                    }
                    className="w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] p-3 text-[13px] leading-[20px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] text-[#525252]">
                    Thank-you message
                  </label>
                  <input
                    value={formDraft.thankYouMessage}
                    onChange={(e) =>
                      setFormDraft({
                        ...formDraft,
                        thankYouMessage: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[13px] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#737373]">Accent</span>
                    {STUDIO_INK_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-label={`Set form accent to ${swatch.label}`}
                        onClick={() =>
                          setFormDraft({
                            ...formDraft,
                            accentColor: swatch.hex,
                          })
                        }
                        style={{ backgroundColor: swatch.hex }}
                        className={`h-6 w-6 rounded-[6px] ${
                          formDraft.accentColor.toUpperCase() ===
                          swatch.hex.toUpperCase()
                            ? "ring-2 ring-[#171717] ring-offset-2"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      />
                    ))}
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[#171717]">
                    <input
                      type="checkbox"
                      checked={formDraft.allowVideo}
                      onChange={(e) =>
                        setFormDraft({
                          ...formDraft,
                          allowVideo: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#1D4ED8]"
                    />
                    Allow video and audio clips
                  </label>
                </div>

                {formError && (
                  <div className="rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={formSaving}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#1D4ED8] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] active:scale-[0.98] disabled:opacity-50"
                >
                  {formSaving && (
                    <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                  )}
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
