"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Link2,
  Loader2,
  Mic,
  Square,
  Upload,
  Video,
} from "lucide-react";
import type { CollectionForm, MediaType } from "@/lib/types";
import { StarRating } from "./StarRating";
import { getInitials, toneForName } from "./WallOfLove";

interface CollectFormClientProps {
  form: CollectionForm;
  projectName: string;
}

export function CollectFormClient({ form, projectName }: CollectFormClientProps) {
  const accent =
    form.accentColor && form.accentColor.toUpperCase() !== "#E5482E"
      ? form.accentColor
      : "#1D4ED8";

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
      setError(
        "Browser recording is unavailable here. Upload a video or audio file, or paste a link instead."
      );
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
      setError(
        "Microphone permission is unavailable. Upload a file or paste a video link instead."
      );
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
      <div className="mx-auto max-w-xl rounded-[16px] border border-[#171717]/[0.08] bg-white p-8 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div className="mb-4 flex items-center gap-3">
          <CheckCircle2 size={16} strokeWidth={1.5} className="text-[#16A34A]" />
          <span className="font-mono-code text-[12px] text-[#737373]">
            Submitted · Pending review
          </span>
        </div>

        <h1 className="text-[28px] font-medium leading-[1.2] text-[#171717]">
          Thank you, {authorName}
        </h1>
        <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">
          {submittedMessage.replace(/!+/g, ".")}
        </p>

        <div className="mt-6 rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-5">
          <StarRating rating={rating} size={16} />
          <p className="mt-3 text-[15px] leading-[1.6] text-[#171717]">“{quote}”</p>
          <p className="mt-3 font-mono-code text-[12px] text-[#737373]">
            Status: Pending moderation
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard"
            style={{ backgroundColor: accent }}
            className="inline-flex h-11 items-center justify-center rounded-[8px] px-5 text-[14px] font-medium text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            Moderate in dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-[8px] border border-[#171717]/[0.12] bg-[#F4F4F5] px-5 text-[14px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#E4E4E7]"
          >
            Back to Wall of Love
          </Link>
        </div>
      </div>
    );
  }

  const previewName = authorName.trim() || "Alex Rivera";
  const previewMeta = [
    authorRole.trim() || "Founder",
    authorCompany.trim() || "Acme DevTools",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Main Form Column */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-[16px] border border-[#171717]/[0.08] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8 lg:col-span-7"
      >
        <div>
          <p className="font-mono-code text-[12px] text-[#737373]">
            {projectName} · /collect/{form.slug}
          </p>
          <h1 className="mt-2 text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] sm:text-[32px]">
            {form.title.replace(/\.$/, "")}
          </h1>
          {form.subtitle && (
            <p className="mt-2 text-[14px] leading-[22px] text-[#525252]">
              {form.subtitle}
            </p>
          )}
        </div>

        {/* Guided Prompts */}
        {form.prompts.length > 0 && (
          <div className="rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-4">
            <div className="mb-3 text-[12px] font-medium text-[#737373]">
              Helpful prompts
            </div>
            <ul className="space-y-2 text-[13px] leading-[20px] text-[#525252]">
              {form.prompts.map((prompt, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="font-mono-code w-4 shrink-0 text-[12px] tabular-nums text-[#737373]">
                    {idx + 1}.
                  </span>
                  <span>{prompt}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Rating Picker */}
        <div>
          <label className="mb-2 block text-[12px] font-medium text-[#525252]">
            Rating
          </label>
          <div className="flex items-center gap-3">
            <StarRating rating={rating} size={20} interactive onChange={setRating} />
            <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">
              {rating} / 5
            </span>
          </div>
        </div>

        {/* Written Quote */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="quote"
              className="text-[12px] font-medium text-[#525252]"
            >
              Your testimonial
            </label>
            <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">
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
            placeholder="Share what problem this solved and what changed for your team"
            className="w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-4 py-3 text-[14px] leading-[22px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Author Details */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="authorName"
              className="mb-2 block text-[12px] font-medium text-[#525252]"
            >
              Name
            </label>
            <input
              id="authorName"
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Alex Rivera"
              className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[14px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="authorRole"
              className="mb-2 block text-[12px] font-medium text-[#525252]"
            >
              Role
            </label>
            <input
              id="authorRole"
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Founder and CTO"
              className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[14px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="authorCompany"
              className="mb-2 block text-[12px] font-medium text-[#525252]"
            >
              Company
            </label>
            <input
              id="authorCompany"
              type="text"
              value={authorCompany}
              onChange={(e) => setAuthorCompany(e.target.value)}
              placeholder="Acme DevTools"
              className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[14px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="authorAvatarUrl"
              className="mb-2 block text-[12px] font-medium text-[#525252]"
            >
              Avatar URL (optional)
            </label>
            <input
              id="authorAvatarUrl"
              type="url"
              value={authorAvatarUrl}
              onChange={(e) => setAuthorAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[14px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Optional Video / Audio Attachment */}
        {form.allowVideo && (
          <div className="rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#525252]">
                <Video size={16} strokeWidth={1.5} className="text-[#737373]" />
                Video or voice clip (optional)
              </span>
              <div className="inline-flex rounded-[8px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => setMediaMode("url")}
                  className={`inline-flex h-7 items-center gap-2 rounded-[4px] px-3 font-medium transition-colors duration-150 ${
                    mediaMode === "url"
                      ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                      : "text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  <Link2 size={16} strokeWidth={1.5} />
                  Link
                </button>
                <button
                  type="button"
                  onClick={() => setMediaMode("upload")}
                  className={`inline-flex h-7 items-center gap-2 rounded-[4px] px-3 font-medium transition-colors duration-150 ${
                    mediaMode === "upload"
                      ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                      : "text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  <Upload size={16} strokeWidth={1.5} />
                  Upload or record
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
                placeholder="https://www.loom.com/share/..."
                className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-white px-3 text-[14px] text-[#171717] placeholder:text-[#737373] focus:border-[#1D4ED8] focus:outline-none"
              />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white px-4 text-[13px] font-medium text-[#171717] transition-colors duration-150 hover:bg-[#F4F4F5]">
                  <Upload size={16} strokeWidth={1.5} className="text-[#737373]" />
                  {uploading ? "Uploading" : "Choose file"}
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
                  className={`inline-flex h-9 items-center gap-2 rounded-[8px] px-4 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] ${
                    recording
                      ? "bg-[#DC2626] text-white"
                      : "border border-[#171717]/[0.12] bg-white text-[#171717] hover:bg-[#F4F4F5]"
                  }`}
                >
                  {recording ? (
                    <Square size={16} strokeWidth={1.5} />
                  ) : (
                    <Mic size={16} strokeWidth={1.5} className="text-[#737373]" />
                  )}
                  {recording ? "Stop recording" : "Record voice note"}
                </button>

                {mediaUrl && (
                  <span className="font-mono-code text-[12px] text-[#16A34A]">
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
            className="mb-2 block text-[12px] font-medium text-[#525252]"
          >
            Social handle (optional)
          </label>
          <input
            id="authorHandle"
            type="text"
            value={authorHandle}
            onChange={(e) => setAuthorHandle(e.target.value)}
            placeholder="@alexrivera"
            className="h-10 w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[14px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || uploading}
          style={{ backgroundColor: accent }}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] px-5 text-[14px] font-medium text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          {submitting && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          {submitting ? "Submitting" : "Submit testimonial"}
        </button>

        <p className="text-center text-[12px] text-[#737373]">
          Submissions enter moderation before appearing publicly · Powered by{" "}
          <Link
            href="/"
            className="text-[#525252] underline decoration-[#171717]/25 underline-offset-4 hover:text-[#171717]"
          >
            r8
          </Link>
        </p>
      </form>

      {/* Live Gallery Card Preview Column */}
      <aside className="lg:col-span-5">
        <div className="sticky top-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#737373]">
              Live card preview
            </span>
            <span className="font-mono-code text-[12px] text-[#737373]">
              Pending until approved
            </span>
          </div>

          <article className="rounded-[12px] border border-[#171717]/[0.08] bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
            <div className="mb-4 flex items-center justify-between">
              <StarRating rating={rating} size={16} />
            </div>

            <p className="text-[15px] leading-[1.6] text-[#171717] whitespace-pre-line">
              “
              {quote.trim() ||
                "Switching to r8 took less than two minutes. Our Wall of Love loads cleanly and matches our typography."}
              ”
            </p>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#171717]/[0.08] pt-4">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-medium ${toneForName(
                    previewName
                  )}`}
                >
                  {getInitials(previewName)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-[#171717]">
                    {previewName}
                  </div>
                  <div className="truncate text-[13px] text-[#525252]">
                    {previewMeta}
                  </div>
                </div>
              </div>
              <span className="font-mono-code shrink-0 text-[12px] text-[#737373]">
                Direct · Today
              </span>
            </div>
          </article>

          <div className="rounded-[12px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-4 text-[13px] leading-[20px] text-[#525252]">
            Every field and link is sanitized server-side before saving. No account
            required to share feedback.
          </div>
        </div>
      </aside>
    </div>
  );
}
