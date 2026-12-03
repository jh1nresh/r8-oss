"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Link2,
  Loader2,
  Mic,
  Sparkles,
  Square,
  Upload,
  Video,
} from "lucide-react";
import type { CollectionForm, MediaType } from "@/lib/types";
import { StarRating } from "./StarRating";

interface CollectFormClientProps {
  form: CollectionForm;
  projectName: string;
}

export function CollectFormClient({ form, projectName }: CollectFormClientProps) {
  const [rating, setRating] = useState<number>(5);
  const [quote, setQuote] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("");
  const [authorCompany, setAuthorCompany] = useState("");
  const [authorHandle, setAuthorHandle] = useState("");
  const [authorAvatarUrl, setAuthorAvatarUrl] = useState("");

  const [mediaMode, setMediaMode] = useState<"url" | "upload">("url");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<MediaType>("none");
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const uploadBlob = async (blob: Blob, filename: string, mimeType: string) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", new File([blob], filename, { type: mimeType }));
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }
      setMediaUrl(data.media.url);
      setMediaType(data.media.mediaType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload clip");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadBlob(file, file.name, file.type || "video/mp4");
  };

  const toggleVoiceRecord = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Browser recording is unavailable here — upload a video/audio file or paste a URL instead.");
      return;
    }

    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/ogg";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (evt) => {
        if (evt.data.size > 0) chunksRef.current.push(evt.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        await uploadBlob(blob, "voice-note.webm", mimeType);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone permission denied or unavailable. You can still upload a file or paste a video URL.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const resolvedMediaType: MediaType = mediaUrl.trim()
        ? mediaType === "none"
          ? "video"
          : mediaType
        : "none";

      const res = await fetch(`/api/forms/${encodeURIComponent(form.slug)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          quote,
          authorName,
          authorRole,
          authorCompany,
          authorHandle,
          authorAvatarUrl,
          mediaUrl: mediaUrl.trim(),
          mediaType: resolvedMediaType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit testimonial");
      }
      setSubmittedMessage(data.thankYouMessage || form.thankYouMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedMessage) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[#141210]/10 bg-white p-8 text-center shadow-sm sm:p-10">
        <div
          className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-white"
          style={{ backgroundColor: form.accentColor }}
        >
          <CheckCircle2 size={28} />
        </div>
        <h2 className="font-display text-4xl tracking-tight text-[#141210]">
          Thank you, {authorName}!
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5C5852]">
          {submittedMessage}
        </p>
        <div className="mt-6 rounded-2xl border border-[#141210]/[0.08] bg-[#FAF9F6] p-4 text-left">
          <StarRating rating={rating} size={14} />
          <p className="mt-2 text-sm text-[#26231F]">“{quote}”</p>
          <p className="mt-2 text-xs text-[#6A655D]">
            Status: <span className="font-semibold text-[#B45309]">Pending moderation</span>
          </p>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-[#141210]/12 px-4 py-2.5 text-xs font-semibold text-[#141210] hover:bg-[#F4F2ED]"
          >
            Back to Wall of Love
          </Link>
          <Link
            href="/dashboard"
            style={{ backgroundColor: form.accentColor }}
            className="rounded-xl px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Moderate in Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Main Form Column */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-[#141210]/[0.09] bg-white p-6 shadow-[0_8px_32px_rgba(20,18,16,0.04)] sm:p-8 lg:col-span-7"
      >
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono-code text-[11px] font-semibold text-white"
              style={{ backgroundColor: form.accentColor }}
            >
              {projectName} · /collect/{form.slug}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6A655D] hover:text-[#141210]"
            >
              <ArrowLeft size={12} />
              Wall of Love
            </Link>
          </div>
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            {form.title}
          </h1>
          {form.subtitle && (
            <p className="mt-2 text-sm leading-relaxed text-[#5C5852]">
              {form.subtitle}
            </p>
          )}
        </div>

        {/* Guided Prompts */}
        {form.prompts.length > 0 && (
          <div className="rounded-2xl border border-[#141210]/[0.07] bg-[#FAF9F6] p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6A655D]">
              <Sparkles size={12} style={{ color: form.accentColor }} />
              Helpful prompts
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[#5C5852]">
              {form.prompts.map((prompt, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="font-mono-code font-semibold text-[#141210]/50">
                    0{idx + 1}
                  </span>
                  <span>{prompt}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Rating Picker */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#5C5852]">
            Your Rating *
          </label>
          <div className="flex items-center gap-3">
            <StarRating rating={rating} size={24} interactive onChange={setRating} />
            <span className="font-mono-code text-xs font-semibold text-[#5C5852]">
              {rating} / 5 stars
            </span>
          </div>
        </div>

        {/* Written Quote */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="quote"
              className="text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
            >
              Your Testimonial *
            </label>
            <span className="font-mono-code text-[11px] text-[#8C867D]">
              {quote.length} / 2000
            </span>
          </div>
          <textarea
            id="quote"
            required
            minLength={5}
            maxLength={2000}
            rows={4}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="What specific problem did this solve for you, and what changed after switching?"
            className="w-full rounded-2xl border border-[#141210]/14 bg-[#FAF9F6] px-4 py-3 text-sm leading-relaxed text-[#141210] placeholder:text-[#9A958C] focus:border-[#141210] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Author Details */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="authorName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
            >
              Your Name *
            </label>
            <input
              id="authorName"
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full rounded-xl border border-[#141210]/14 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#141210] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="authorRole"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
            >
              Role / Title
            </label>
            <input
              id="authorRole"
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Founder & CTO"
              className="w-full rounded-xl border border-[#141210]/14 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#141210] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="authorCompany"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
            >
              Company
            </label>
            <input
              id="authorCompany"
              type="text"
              value={authorCompany}
              onChange={(e) => setAuthorCompany(e.target.value)}
              placeholder="Acme DevTools"
              className="w-full rounded-xl border border-[#141210]/14 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#141210] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="authorAvatarUrl"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
            >
              Avatar URL (Optional)
            </label>
            <input
              id="authorAvatarUrl"
              type="url"
              value={authorAvatarUrl}
              onChange={(e) => setAuthorAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-[#141210]/14 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#141210] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Optional Video / Audio Attachment */}
        {form.allowVideo && (
          <div className="rounded-2xl border border-[#141210]/[0.09] bg-[#FAF9F6] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C5852]">
                <Video size={13} style={{ color: form.accentColor }} />
                Optional Video or Voice Clip
              </span>
              <div className="inline-flex rounded-lg border border-[#141210]/10 bg-white p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setMediaMode("url")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 ${
                    mediaMode === "url" ? "bg-[#141210] text-white" : "text-[#5C5852]"
                  }`}
                >
                  <Link2 size={11} />
                  Paste URL
                </button>
                <button
                  type="button"
                  onClick={() => setMediaMode("upload")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 ${
                    mediaMode === "upload" ? "bg-[#141210] text-white" : "text-[#5C5852]"
                  }`}
                >
                  <Upload size={11} />
                  Upload / Record
                </button>
              </div>
            </div>

            {mediaMode === "url" ? (
              <input
                type="url"
                value={mediaUrl}
                onChange={(e) => {
                  setMediaUrl(e.target.value);
                  setMediaType(e.target.value.trim() ? "video" : "none");
                }}
                placeholder="https://www.loom.com/share/... or direct .mp4 URL"
                className="w-full rounded-xl border border-[#141210]/12 bg-white px-3.5 py-2 text-sm focus:border-[#141210] focus:outline-none"
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#141210]/14 bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F4F2ED]">
                  <Upload size={13} />
                  {uploading ? "Uploading..." : "Choose Video / Audio"}
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,audio/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={toggleVoiceRecord}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    recording
                      ? "bg-[#DC2626] text-white"
                      : "border border-[#141210]/14 bg-white text-[#141210] hover:bg-[#F4F2ED]"
                  }`}
                >
                  {recording ? <Square size={12} /> : <Mic size={13} />}
                  {recording ? "Stop Recording" : "Record Voice Note"}
                </button>

                {mediaUrl && (
                  <span className="font-mono-code text-[11px] text-[#15803D]">
                    Clip attached ({mediaType})
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="authorHandle"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
          >
            Social Handle (Optional)
          </label>
          <input
            id="authorHandle"
            type="text"
            value={authorHandle}
            onChange={(e) => setAuthorHandle(e.target.value)}
            placeholder="@alexrivera"
            className="w-full rounded-xl border border-[#141210]/14 bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#141210] focus:bg-white focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || uploading}
          style={{ backgroundColor: form.accentColor }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-92 disabled:opacity-50"
        >
          {submitting && <Loader2 size={15} className="animate-spin" />}
          {submitting ? "Submitting..." : "Submit Testimonial"}
        </button>

        <p className="text-center text-[11px] text-[#8C867D]">
          Submissions enter moderation before appearing publicly. Powered by open-source{" "}
          <Link href="/" className="font-semibold text-[#5C5852] underline">
            r8
          </Link>
          .
        </p>
      </form>

      {/* Live Card Preview Column */}
      <aside className="lg:col-span-5">
        <div className="sticky top-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-code text-xs font-semibold uppercase tracking-widest text-[#6A655D]">
              Live Card Preview
            </span>
            <span className="rounded-full border border-[#141210]/10 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5C5852]">
              Pending until approved
            </span>
          </div>

          <div className="rounded-2xl border border-[#141210]/[0.09] bg-white p-6 shadow-[0_8px_32px_rgba(20,18,16,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <StarRating rating={rating} size={15} />
              <span className="inline-flex items-center gap-1 rounded-full border border-[#141210]/[0.08] bg-[#F4F2ED] px-2 py-0.5 text-[11px] font-medium text-[#5C5852]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                Verified
              </span>
            </div>

            <p className="text-[15px] leading-relaxed text-[#26231F] whitespace-pre-line">
              “
              {quote.trim() ||
                "Switching to r8 took less than two minutes. Our Wall of Love loads instantly and we stopped paying $59/mo for a testimonial widget."}
              ”
            </p>

            <div className="mt-6 flex items-center gap-3 border-t border-[#141210]/[0.07] pt-4">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: form.accentColor }}
              >
                {(authorName.trim() || "AR")
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-[#141210]">
                  {authorName.trim() || "Alex Rivera"}
                </div>
                <div className="text-xs text-[#6A655D]">
                  {[authorRole.trim() || "Founder", authorCompany.trim() || "Acme DevTools"]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#141210]/[0.08] bg-[#F4F1EA]/70 p-4 text-xs leading-relaxed text-[#5C5852]">
            <strong className="font-semibold text-[#141210]">
              Why teams love r8 forms:
            </strong>{" "}
            Every text field and URL is strictly sanitized server-side. No login walls, no
            clunky popups, and optional 1-click voice or video attachments.
          </div>
        </div>
      </aside>
    </div>
  );
}
