"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  ExternalLink,
  FileText,
  GalleryHorizontalEnd,
  Inbox,
  LayoutGrid,
  Loader2,
  Lock,
  Moon,
  Pencil,
  Plus,
  Search,
  Share2,
  Sliders,
  Sparkles,
  Sun,
  Tag,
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
import { StarRating } from "./StarRating";
import { WallOfLove } from "./WallOfLove";

type DashboardTab = "inbox" | "studio" | "import" | "forms";

interface DashboardClientProps {
  project: Project;
  initialTestimonials: Testimonial[];
  initialForms: CollectionForm[];
  entitlements: EnterpriseEntitlements;
  initialTab?: DashboardTab;
}

const ACCENT_SWATCHES = ["#E5482E", "#0F766E", "#2563EB", "#B45309", "#141210"];

export function DashboardClient({
  project,
  initialTestimonials,
  initialForms,
  entitlements,
  initialTab = "inbox",
}: DashboardClientProps) {
  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initialTestimonials);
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
  const [widgetAccent, setWidgetAccent] = useState<string>(project.accentColor || "#E5482E");
  const [widgetRadius, setWidgetRadius] = useState<number>(16);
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
    thankYouMessage: "Thank you! Your testimonial has been submitted for review.",
    accentColor: "#E5482E",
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
      notify("Copy failed — select and copy manually");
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
    return {
      total: testimonials.length,
      approved: approved.length,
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
        const hay = `${t.quote} ${t.authorName} ${t.authorCompany} ${t.authorRole} ${t.tags.join(" ")}`.toLowerCase();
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
      setImportError("Paste an X/Twitter, LinkedIn, or Product Hunt URL first.");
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
          ? "Fetched post content live! Review the card below and save."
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
          ? "Imported & published to Wall of Love"
          : "Imported into Pending Inbox"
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
      accentColor: form.accentColor,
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
      thankYouMessage: "Thank you! Your testimonial has been submitted for review.",
      accentColor: "#E5482E",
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
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3102";

  const scriptSnippet = `<script src="${originPlaceholder}/widget.js" data-project="${project.slug}" data-layout="${widgetLayout}" data-theme="${widgetTheme}" data-accent="${widgetAccent}" data-radius="${widgetRadius}" data-ratings="${widgetShowRatings}" data-dates="${widgetShowDates}"${
    widgetFeaturedOnly ? ' data-featured="true"' : ""
  }${effectiveHideBadge ? ' data-hide-badge="true"' : ""} async></script>`;

  const embedPath = `/embed/${project.slug}?layout=${widgetLayout}&theme=${widgetTheme}&accent=${encodeURIComponent(
    widgetAccent
  )}&radius=${widgetRadius}&ratings=${widgetShowRatings}&dates=${widgetShowDates}&featured=${widgetFeaturedOnly}&hideBadge=${effectiveHideBadge}`;

  const iframeSnippet = `<iframe src="${originPlaceholder}${embedPath}" width="100%" height="560" frameborder="0" loading="lazy" title="Wall of Love powered by r8"></iframe>`;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141210]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#141210]/[0.08] bg-[#FAF9F6]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5482E] font-mono-code text-sm font-bold text-white">
                r8
              </span>
              <span className="text-sm font-bold tracking-tight">Workspace</span>
            </Link>
            <span className="text-[#141210]/20">/</span>
            <span className="font-mono-code text-xs font-medium text-[#5C5852]">
              {project.slug}
            </span>
            <span className="rounded-full border border-[#141210]/10 bg-white px-2 py-0.5 font-mono-code text-[10px] font-semibold uppercase text-[#5C5852]">
              {entitlements.tier}
            </span>
          </div>

          {/* Primary Navigation Tabs */}
          <nav
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[#141210]/[0.08] bg-white p-1"
            role="tablist"
            aria-label="Dashboard sections"
          >
            {[
              {
                id: "inbox" as const,
                label: "Inbox",
                icon: Inbox,
                badge: stats.pending > 0 ? stats.pending : undefined,
              },
              { id: "studio" as const, label: "Widget Studio", icon: Sliders },
              { id: "import" as const, label: "Social Import", icon: Share2 },
              { id: "forms" as const, label: "Forms", icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#141210] text-white"
                      : "text-[#5C5852] hover:bg-[#F4F2ED] hover:text-[#141210]"
                  }`}
                >
                  <Icon size={13} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono-code text-[10px] ${
                        active
                          ? "bg-[#E5482E] text-white"
                          : "bg-[#FEF3C7] text-[#92400E]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/collect/demo"
              className="inline-flex items-center gap-1 rounded-xl border border-[#141210]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F4F2ED]"
            >
              Collect Form
              <ExternalLink size={11} />
            </Link>
            <Link
              href={embedPath}
              className="inline-flex items-center gap-1 rounded-xl bg-[#E5482E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#CE3C24]"
            >
              Live Embed
              <ExternalLink size={11} />
            </Link>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#141210] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          <CheckCircle2 size={14} className="text-[#4ADE80]" />
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Metrics Bar */}
        <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            {
              label: "Approved Live",
              value: stats.approved,
              tone: "text-[#15803D]",
              sub: "Visible on widgets",
            },
            {
              label: "Pending Review",
              value: stats.pending,
              tone: "text-[#B45309]",
              sub: "Hidden until approved",
            },
            {
              label: "Featured Quotes",
              value: stats.featured,
              tone: "text-[#E5482E]",
              sub: "Pinned to top",
            },
            {
              label: "Average Rating",
              value: `${stats.avgRating.toFixed(1)}★`,
              tone: "text-[#141210]",
              sub: "Approved score",
            },
            {
              label: "Collection Forms",
              value: forms.length,
              tone: "text-[#141210]",
              sub: "Active public links",
            },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-2xl border border-[#141210]/[0.08] bg-white px-4 py-3.5 shadow-2xs"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746B]">
                {m.label}
              </div>
              <div className={`font-display mt-1 text-3xl leading-none ${m.tone}`}>
                {m.value}
              </div>
              <div className="mt-1 text-[11px] text-[#8C867D]">{m.sub}</div>
            </div>
          ))}
        </section>

        {/* ─── TAB 1: MODERATION INBOX ─────────────────────────────────────── */}
        {tab === "inbox" && (
          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#141210]/[0.08] bg-white p-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: `All (${stats.total})` },
                    { id: "pending", label: `Pending (${stats.pending})` },
                    { id: "approved", label: `Approved (${stats.approved})` },
                    { id: "featured", label: `Featured (${stats.featured})` },
                    { id: "archived", label: `Archived (${stats.archived})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === f.id
                        ? "bg-[#141210] text-white"
                        : "bg-[#FAF9F6] text-[#5C5852] hover:bg-[#EFECE4]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8C867D]"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search quotes, authors, tags..."
                  className="w-full rounded-xl border border-[#141210]/12 bg-[#FAF9F6] py-1.5 pl-8 pr-3 text-xs focus:border-[#141210] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {filteredTestimonials.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#141210]/15 bg-white p-12 text-center text-sm text-[#6A655D]">
                No testimonials match this filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {filteredTestimonials.map((item) => {
                  const isEditing = editingId === item.id && editDraft !== null;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#141210]/[0.09] bg-white p-5 shadow-2xs"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#5C5852]">
                              Edit Testimonial
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="rounded-md p-1 text-[#6A655D] hover:bg-[#F4F2ED]"
                            >
                              <X size={14} />
                            </button>
                          </div>
                          <StarRating
                            rating={editDraft.rating}
                            interactive
                            size={18}
                            onChange={(r) => setEditDraft({ ...editDraft, rating: r })}
                          />
                          <textarea
                            rows={3}
                            value={editDraft.quote}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, quote: e.target.value })
                            }
                            className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] p-2.5 text-xs focus:border-[#141210] focus:bg-white focus:outline-none"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              value={editDraft.authorName}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, authorName: e.target.value })
                              }
                              placeholder="Name"
                              className="rounded-lg border border-[#141210]/15 px-2.5 py-1.5 text-xs"
                            />
                            <input
                              value={editDraft.authorRole}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, authorRole: e.target.value })
                              }
                              placeholder="Role"
                              className="rounded-lg border border-[#141210]/15 px-2.5 py-1.5 text-xs"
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
                              className="rounded-lg border border-[#141210]/15 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <input
                            value={editDraft.tags}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, tags: e.target.value })
                            }
                            placeholder="Tags (comma-separated, e.g. pricing, dx, migration)"
                            className="w-full rounded-lg border border-[#141210]/15 px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="rounded-lg border border-[#141210]/12 px-3 py-1.5 text-xs font-medium"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="rounded-lg bg-[#141210] px-3.5 py-1.5 text-xs font-semibold text-white"
                            >
                              Save Changes
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                    item.status === "approved"
                                      ? "bg-[#DCFCE7] text-[#166534]"
                                      : item.status === "pending"
                                      ? "bg-[#FEF3C7] text-[#92400E]"
                                      : "bg-[#F3F4F6] text-[#4B5563]"
                                  }`}
                                >
                                  {item.status}
                                </span>
                                {item.featured && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECE8] px-2 py-0.5 text-[10px] font-semibold text-[#C2361D]">
                                    <Sparkles size={10} />
                                    Featured
                                  </span>
                                )}
                                <span className="rounded-full border border-[#141210]/10 px-2 py-0.5 font-mono-code text-[10px] text-[#6A655D]">
                                  {item.source}
                                </span>
                              </div>
                              <StarRating rating={item.rating} size={13} />
                            </div>

                            <p className="text-sm leading-relaxed text-[#26231F]">
                              “{item.quote}”
                            </p>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6A655D]">
                              <div>
                                <strong className="font-semibold text-[#141210]">
                                  {item.authorName}
                                </strong>
                                {(item.authorRole || item.authorCompany) && (
                                  <span>
                                    {" "}
                                    · {[item.authorRole, item.authorCompany]
                                      .filter(Boolean)
                                      .join(" at ")}
                                  </span>
                                )}
                              </div>
                              {item.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {item.tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-md bg-[#FAF9F6] px-1.5 py-0.5 font-mono-code text-[10px] text-[#6A655D] ring-1 ring-[#141210]/[0.07]"
                                    >
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Action Bar */}
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#141210]/[0.06] pt-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.status !== "approved" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchTestimonial(
                                      item.id,
                                      { status: "approved" },
                                      "Approved & live on widgets"
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                                >
                                  <Check size={12} />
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
                                        ? "Removed from Featured"
                                        : "Pinned as Featured"
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                    item.featured
                                      ? "border-[#E5482E]/30 bg-[#FDECE8] text-[#B8321A]"
                                      : "border-[#141210]/12 bg-white text-[#141210] hover:bg-[#FAF9F6]"
                                  }`}
                                >
                                  <Sparkles size={12} />
                                  {item.featured ? "Unfeature" : "Feature"}
                                </button>
                              )}

                              {item.status !== "archived" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchTestimonial(
                                      item.id,
                                      { status: "archived" },
                                      "Moved to Archive"
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#141210]/12 px-2.5 py-1.5 text-xs font-medium text-[#5C5852] hover:bg-[#F4F2ED]"
                                >
                                  <Archive size={12} />
                                  Archive
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                aria-label="Edit testimonial"
                                className="rounded-lg p-1.5 text-[#6A655D] hover:bg-[#F4F2ED] hover:text-[#141210]"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeTestimonial(item.id)}
                                aria-label="Delete testimonial"
                                className="rounded-lg p-1.5 text-[#6A655D] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── TAB 2: WIDGET STUDIO ────────────────────────────────────────── */}
        {tab === "studio" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Controls Column */}
            <div className="space-y-5 rounded-3xl border border-[#141210]/[0.09] bg-white p-5 lg:col-span-4">
              <div>
                <h2 className="text-base font-bold tracking-tight">Widget Studio</h2>
                <p className="mt-0.5 text-xs text-[#6A655D]">
                  Only <strong>approved</strong> testimonials render in embeds. Pending and
                  archived items are strictly excluded.
                </p>
              </div>

              {/* Layout */}
              <div>
                <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Layout
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "masonry", label: "Masonry Grid", icon: LayoutGrid },
                      { id: "marquee", label: "Marquee", icon: GalleryHorizontalEnd },
                      { id: "carousel", label: "Spotlight", icon: Sparkles },
                      { id: "badge", label: "Proof Pill", icon: Tag },
                    ] as const
                  ).map((l) => {
                    const Icon = l.icon;
                    const active = widgetLayout === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setWidgetLayout(l.id)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#141210] bg-[#141210] text-white"
                            : "border-[#141210]/10 bg-[#FAF9F6] text-[#5C5852] hover:bg-[#EFECE4]"
                        }`}
                      >
                        <Icon size={13} />
                        {l.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme */}
              <div>
                <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Theme
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWidgetTheme("light")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                      widgetTheme === "light"
                        ? "border-[#141210] bg-[#141210] text-white"
                        : "border-[#141210]/10 bg-[#FAF9F6] text-[#5C5852]"
                    }`}
                  >
                    <Sun size={13} />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setWidgetTheme("dark")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                      widgetTheme === "dark"
                        ? "border-[#141210] bg-[#141210] text-white"
                        : "border-[#141210]/10 bg-[#FAF9F6] text-[#5C5852]"
                    }`}
                  >
                    <Moon size={13} />
                    Dark
                  </button>
                </div>
              </div>

              {/* Accent Color */}
              <div>
                <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Accent Color
                </label>
                <div className="flex items-center gap-2">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setWidgetAccent(hex)}
                      style={{ backgroundColor: hex }}
                      className={`h-6 w-6 rounded-full ${
                        widgetAccent === hex
                          ? "ring-2 ring-[#141210] ring-offset-2"
                          : "opacity-80 hover:opacity-100"
                      }`}
                    />
                  ))}
                  <input
                    type="text"
                    value={widgetAccent}
                    onChange={(e) => setWidgetAccent(e.target.value)}
                    className="font-mono-code ml-auto w-24 rounded-lg border border-[#141210]/12 px-2 py-1 text-xs"
                  />
                </div>
              </div>

              {/* Corner Radius */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  <span>Card Border Radius</span>
                  <span className="font-mono-code text-[#141210]">{widgetRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={28}
                  step={2}
                  value={widgetRadius}
                  onChange={(e) => setWidgetRadius(Number(e.target.value))}
                  className="w-full accent-[#E5482E]"
                />
              </div>

              {/* Toggles */}
              <div className="space-y-2.5 border-t border-[#141210]/[0.07] pt-4 text-xs">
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
                    className="flex cursor-pointer items-center justify-between"
                  >
                    <span className="font-medium text-[#26231F]">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.onChange(e.target.checked)}
                      className="h-4 w-4 accent-[#E5482E]"
                    />
                  </label>
                ))}

                <div className="flex items-center justify-between rounded-xl border border-[#141210]/[0.08] bg-[#FAF9F6] px-3 py-2">
                  <div>
                    <div className="flex items-center gap-1 font-semibold text-[#141210]">
                      <Lock size={11} className="text-[#E5482E]" />
                      Hide &quot;Collected with r8&quot; badge
                    </div>
                    <div className="text-[11px] text-[#7A746B]">
                      {entitlements.features.remove_badge
                        ? "Unlocked via Cloud Pro / EE"
                        : "Cloud Pro ($19/mo) or R8_LICENSE_KEY"}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!entitlements.features.remove_badge}
                    checked={effectiveHideBadge}
                    onChange={(e) => setWidgetHideBadge(e.target.checked)}
                    className="h-4 w-4 accent-[#E5482E] disabled:opacity-40"
                  />
                </div>
              </div>
            </div>

            {/* Live Preview + Embed Code Column */}
            <div className="space-y-4 lg:col-span-8">
              <div
                className={`rounded-3xl border p-5 sm:p-6 ${
                  widgetTheme === "dark"
                    ? "border-white/10 bg-[#0B0B0D]"
                    : "border-[#141210]/[0.09] bg-[#F4F1EA]/70"
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span
                    className={`font-mono-code text-[11px] font-semibold uppercase tracking-wider ${
                      widgetTheme === "dark" ? "text-[#9A968E]" : "text-[#6A655D]"
                    }`}
                  >
                    Live Preview · {approvedForStudio.length} approved quotes
                  </span>
                  <Link
                    href={embedPath}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E5482E] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Open /embed/{project.slug}
                    <ExternalLink size={11} />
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
              <div className="space-y-3 rounded-2xl border border-[#141210]/10 bg-[#141210] p-5 text-[#FAF9F6]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Code2 size={15} className="text-[#FDBA74]" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      1-Line Script Embed (Auto-Resizing)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(scriptSnippet, "script")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F4F2ED]"
                  >
                    {copiedKey === "script" ? <Check size={12} /> : <ClipboardCopy size={12} />}
                    {copiedKey === "script" ? "Copied" : "Copy Script"}
                  </button>
                </div>
                <pre className="font-mono-code overflow-x-auto rounded-xl bg-white/[0.06] p-3 text-[11px] leading-relaxed text-[#E5E2DC]">
                  {scriptSnippet}
                </pre>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A8A49C]">
                    Direct Iframe Fallback
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(iframeSnippet, "iframe")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-medium text-[#E5E2DC] hover:bg-white/10"
                  >
                    {copiedKey === "iframe" ? <Check size={11} /> : <ClipboardCopy size={11} />}
                    Copy Iframe
                  </button>
                </div>
                <pre className="font-mono-code overflow-x-auto rounded-xl bg-white/[0.04] p-3 text-[11px] text-[#B8B4AC]">
                  {iframeSnippet}
                </pre>
              </div>
            </div>
          </section>
        )}

        {/* ─── TAB 3: SOCIAL IMPORT ────────────────────────────────────────── */}
        {tab === "import" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 rounded-3xl border border-[#141210]/[0.09] bg-white p-6 lg:col-span-7">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  Import from X, LinkedIn, or Product Hunt
                </h2>
                <p className="mt-1 text-xs text-[#6A655D]">
                  Paste a public post URL to auto-fetch via fxtwitter / oEmbed, or edit the
                  fields manually to create a verified social card.
                </p>
              </div>

              {/* URL Fetch Bar */}
              <div className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    placeholder="https://x.com/founder/status/1234567890"
                    className="flex-1 rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#141210] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={importParsing}
                    onClick={() => handleParseSocialUrl()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141210] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2B2723] disabled:opacity-50"
                  >
                    {importParsing && <Loader2 size={13} className="animate-spin" />}
                    Fetch &amp; Parse
                  </button>
                </div>

                {/* Quick Sample Chips */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#7A746B]">
                  <span>Try sample:</span>
                  {[
                    {
                      label: "X Post",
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
                      className="rounded-md border border-[#141210]/10 bg-[#FAF9F6] px-2 py-0.5 font-medium text-[#5C5852] hover:bg-[#EFECE4]"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {importNote && (
                <div className="rounded-xl border border-[#0F766E]/20 bg-[#F0FDFA] px-3.5 py-2.5 text-xs text-[#115E59]">
                  {importNote}
                </div>
              )}

              {importError && (
                <div className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
                  {importError}
                </div>
              )}

              {/* Structured Editor */}
              <div className="grid grid-cols-1 gap-3.5 border-t border-[#141210]/[0.07] pt-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Source Badge
                  </label>
                  <select
                    value={importDraft.source}
                    onChange={(e) =>
                      setImportDraft({
                        ...importDraft,
                        source: e.target.value as TestimonialSource,
                      })
                    }
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs font-medium"
                  >
                    <option value="x">X / Twitter</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="producthunt">Product Hunt</option>
                    <option value="manual">Manual / Direct</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Rating
                  </label>
                  <div className="pt-1">
                    <StarRating
                      rating={importDraft.rating}
                      interactive
                      size={18}
                      onChange={(r) => setImportDraft({ ...importDraft, rating: r })}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Author Name *
                  </label>
                  <input
                    value={importDraft.authorName}
                    onChange={(e) =>
                      setImportDraft({ ...importDraft, authorName: e.target.value })
                    }
                    placeholder="Jordan Lee"
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Handle
                  </label>
                  <input
                    value={importDraft.authorHandle}
                    onChange={(e) =>
                      setImportDraft({ ...importDraft, authorHandle: e.target.value })
                    }
                    placeholder="@jordanlee"
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Role
                  </label>
                  <input
                    value={importDraft.authorRole}
                    onChange={(e) =>
                      setImportDraft({ ...importDraft, authorRole: e.target.value })
                    }
                    placeholder="Founder"
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Company
                  </label>
                  <input
                    value={importDraft.authorCompany}
                    onChange={(e) =>
                      setImportDraft({ ...importDraft, authorCompany: e.target.value })
                    }
                    placeholder="Shipyard"
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Post Quote *
                  </label>
                  <textarea
                    rows={4}
                    value={importDraft.quote}
                    onChange={(e) =>
                      setImportDraft({ ...importDraft, quote: e.target.value })
                    }
                    placeholder="Paste the customer shoutout here..."
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] p-3 text-xs leading-relaxed"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Tags (comma-separated)
                  </label>
                  <input
                    value={importDraft.tags}
                    onChange={(e) =>
                      setImportDraft({ ...importDraft, tags: e.target.value })
                    }
                    placeholder="launch, x-import, pricing"
                    className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={importSaving}
                  onClick={() => handleSaveImport("approved")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5482E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#CE3C24] disabled:opacity-50"
                >
                  <Check size={13} />
                  Import &amp; Approve Live
                </button>
                <button
                  type="button"
                  disabled={importSaving}
                  onClick={() => handleSaveImport("pending")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#141210]/15 px-4 py-2.5 text-xs font-semibold text-[#141210] hover:bg-[#F4F2ED] disabled:opacity-50"
                >
                  Save to Pending Inbox
                </button>
              </div>
            </div>

            {/* Live Card Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-[#141210]/[0.09] bg-[#F4F1EA]/70 p-6">
                <div className="mb-3 font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Imported Card Preview
                </div>
                <div className="rounded-2xl border border-[#141210]/[0.08] bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <StarRating rating={importDraft.rating} size={14} />
                    <span className="rounded-full border border-[#141210]/10 bg-[#F4F2ED] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#5C5852]">
                      {importDraft.source}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#26231F]">
                    “
                    {importDraft.quote ||
                      "Paste a tweet, LinkedIn post, or Product Hunt review URL to preview how it renders on your Wall of Love."}
                    ”
                  </p>
                  <div className="mt-4 border-t border-[#141210]/[0.06] pt-3">
                    <div className="text-xs font-semibold">
                      {importDraft.authorName || "Customer Name"}
                    </div>
                    <div className="text-[11px] text-[#6A655D]">
                      {[
                        importDraft.authorRole,
                        importDraft.authorCompany,
                        importDraft.authorHandle,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "@handle"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ─── TAB 4: COLLECTION FORMS MANAGER ─────────────────────────────── */}
        {tab === "forms" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Existing Forms List */}
            <div className="space-y-3 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold tracking-tight">
                  Shareable Collection Forms
                </h2>
                <button
                  type="button"
                  onClick={resetFormBuilder}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#141210] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus size={13} />
                  New Form
                </button>
              </div>

              {forms.map((form) => {
                const publicPath = `/collect/${form.slug}`;
                const fullUrl = `${originPlaceholder}${publicPath}`;
                return (
                  <div
                    key={form.id}
                    className="rounded-2xl border border-[#141210]/[0.09] bg-white p-5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: form.accentColor }}
                          />
                          <h3 className="text-sm font-bold">{form.title}</h3>
                        </div>
                        <p className="mt-1 text-xs text-[#6A655D]">{form.subtitle}</p>
                        <div className="font-mono-code mt-2 inline-block rounded-md bg-[#FAF9F6] px-2 py-1 text-[11px] text-[#5C5852] ring-1 ring-[#141210]/[0.07]">
                          {publicPath}
                        </div>
                      </div>
                    </div>

                    {form.prompts.length > 0 && (
                      <div className="mt-3 text-[11px] text-[#7A746B]">
                        {form.prompts.length} guided prompt
                        {form.prompts.length > 1 ? "s" : ""} ·{" "}
                        {form.allowVideo ? "Video/audio enabled" : "Text only"}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#141210]/[0.06] pt-3">
                      <button
                        type="button"
                        onClick={() => copyText(fullUrl, `form-${form.slug}`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#141210]/12 px-2.5 py-1.5 text-xs font-semibold hover:bg-[#F4F2ED]"
                      >
                        <ClipboardCopy size={12} />
                        {copiedKey === `form-${form.slug}` ? "Copied Link" : "Copy Link"}
                      </button>
                      <Link
                        href={publicPath}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#141210]/12 px-2.5 py-1.5 text-xs font-semibold hover:bg-[#F4F2ED]"
                      >
                        Open Form
                        <ExternalLink size={11} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditForm(form)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#141210]/12 px-2.5 py-1.5 text-xs font-medium text-[#5C5852] hover:bg-[#F4F2ED]"
                      >
                        <Pencil size={11} />
                        Edit
                      </button>
                      {form.slug !== "demo" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteForm(form.slug)}
                          className="ml-auto rounded-lg p-1.5 text-[#8C867D] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          aria-label={`Delete ${form.slug}`}
                        >
                          <Trash2 size={13} />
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
              className="space-y-4 rounded-3xl border border-[#141210]/[0.09] bg-white p-6 lg:col-span-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold tracking-tight">
                  {editingFormSlug
                    ? `Edit /collect/${editingFormSlug}`
                    : "Create Collection Form"}
                </h3>
                {editingFormSlug && (
                  <button
                    type="button"
                    onClick={resetFormBuilder}
                    className="text-xs font-medium text-[#6A655D] hover:text-[#141210]"
                  >
                    Switch to Create
                  </button>
                )}
              </div>

              {!editingFormSlug && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    URL Slug *
                  </label>
                  <div className="flex items-center rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3">
                    <span className="font-mono-code text-xs text-[#8C867D]">
                      /collect/
                    </span>
                    <input
                      required
                      value={formDraft.slug}
                      onChange={(e) =>
                        setFormDraft({ ...formDraft, slug: e.target.value })
                      }
                      placeholder="customers-2026"
                      className="font-mono-code w-full bg-transparent py-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Headline *
                </label>
                <input
                  required
                  value={formDraft.title}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, title: e.target.value })
                  }
                  placeholder="How has our product helped your team?"
                  className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Subtitle
                </label>
                <input
                  value={formDraft.subtitle}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, subtitle: e.target.value })
                  }
                  placeholder="Takes 45 seconds — honest stories help fellow founders."
                  className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Guided Prompt Questions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={formDraft.promptsText}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, promptsText: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] p-3 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                  Thank-You Message
                </label>
                <input
                  value={formDraft.thankYouMessage}
                  onChange={(e) =>
                    setFormDraft({
                      ...formDraft,
                      thankYouMessage: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#141210]/15 bg-[#FAF9F6] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A655D]">
                    Accent
                  </span>
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        setFormDraft({ ...formDraft, accentColor: hex })
                      }
                      style={{ backgroundColor: hex }}
                      className={`h-5 w-5 rounded-full ${
                        formDraft.accentColor === hex
                          ? "ring-2 ring-[#141210] ring-offset-2"
                          : "opacity-75"
                      }`}
                    />
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={formDraft.allowVideo}
                    onChange={(e) =>
                      setFormDraft({ ...formDraft, allowVideo: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#E5482E]"
                  />
                  Allow video/audio clips
                </label>
              </div>

              {formError && (
                <div className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={formSaving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E5482E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#CE3C24] disabled:opacity-50"
              >
                {formSaving && <Loader2 size={13} className="animate-spin" />}
                {editingFormSlug ? "Save Form Changes" : "Create Collection Form"}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
