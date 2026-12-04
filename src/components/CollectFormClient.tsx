"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Link2, Loader2, Mic, Square, Upload, Video } from "lucide-react";
import type { CollectionForm, MediaType } from "@/lib/types";
import { StarRating } from "./StarRating";
import { TestimonialCard, UI, formatCount, normalizeAccent } from "./WallOfLove";

const AUTHOR_FIELDS = [
  { id: "authorName", label: "Name", placeholder: "Alex Rivera", type: "text", required: true },
  { id: "authorRole", label: "Role", placeholder: "Founder and CTO", type: "text", required: false },
  { id: "authorCompany", label: "Company", placeholder: "Acme DevTools", type: "text", required: false },
  { id: "authorAvatarUrl", label: "Avatar URL (optional)", placeholder: "https://example.com/avatar.jpg", type: "url", required: false },
] as const;

export function CollectFormClient({ form, projectName }: { form: CollectionForm; projectName: string }) {
  const accent = normalizeAccent(form.accentColor);
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [author, setAuthor] = useState({ authorName: "", authorRole: "", authorCompany: "", authorHandle: "", authorAvatarUrl: "" });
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
    setUploading(true); setError(null);
    try {
      const fd = new FormData();
      fd.append("file", new File([blob], filename, { type: mimeType }));
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMediaUrl(data.media.url); setMediaType(data.media.mediaType);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to upload clip"); }
    finally { setUploading(false); }
  };

  const toggleVoiceRecord = async () => {
    if (recording && recorderRef.current) { recorderRef.current.stop(); setRecording(false); return; }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return setError("Browser recording is unavailable here. Upload a file or paste a link instead.");
    }
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/ogg";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (evt) => { if (evt.data.size > 0) chunksRef.current.push(evt.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        await uploadBlob(new Blob(chunksRef.current, { type: mimeType }), "voice-note.webm", mimeType);
      };
      recorderRef.current = recorder; recorder.start(); setRecording(true);
    } catch { setError("Microphone permission is unavailable. Upload a file or paste a video link instead."); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true); setError(null);
    try {
      const resolvedMediaType: MediaType = mediaUrl.trim() ? (mediaType === "none" ? "video" : mediaType) : "none";
      const res = await fetch(`/api/forms/${encodeURIComponent(form.slug)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, quote, ...author, mediaUrl: mediaUrl.trim(), mediaType: resolvedMediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit testimonial");
      setSubmittedMessage(data.thankYouMessage || form.thankYouMessage);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setSubmitting(false); }
  };

  if (submittedMessage) {
    return (
      <div className="mx-auto max-w-xl rounded-[16px] border border-[#171717]/[0.08] bg-white p-8 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div className="mb-4 flex items-center gap-3">
          <CheckCircle2 size={16} strokeWidth={1.5} className="shrink-0 text-[#16A34A]" />
          <span className="font-mono-code text-[12px] text-[#737373]">Submitted · Pending review</span>
        </div>
        <h1 className="break-words text-[28px] font-medium leading-[1.2]">Thank you, {author.authorName}</h1>
        <p className="mt-3 text-[14px] leading-[22px] text-[#525252]">{submittedMessage.replace(/!+/g, ".")}</p>
        <div className="mt-6 rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-5">
          <StarRating rating={rating} size={16} />
          <p className="mt-3 text-[15px] leading-[1.6] break-words [overflow-wrap:anywhere]">“{quote}”</p>
          <p className="mt-3 font-mono-code text-[12px] text-[#737373]">Status: Pending moderation</p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/dashboard" style={{ backgroundColor: accent }} className={`${UI.btnPrimary} h-11 px-5 text-[14px]`}>Moderate in dashboard</Link>
          <Link href="/" className={`${UI.btnSecondary} h-11 px-5 text-[14px]`}>Back to Wall of Love</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="min-w-0 space-y-6 rounded-[16px] border border-[#171717]/[0.08] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8 lg:col-span-7">
        <div>
          <p className="font-mono-code truncate text-[12px] text-[#737373]">{projectName} · /collect/{form.slug}</p>
          <h1 className="mt-2 break-words text-[28px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[32px]">{form.title.replace(/\.$/, "")}</h1>
          {form.subtitle && <p className="mt-2 text-[14px] leading-[22px] text-[#525252]">{form.subtitle}</p>}
        </div>

        {form.prompts.length > 0 && (
          <div className="rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-4">
            <div className="mb-3 text-[12px] font-medium text-[#737373]">Helpful prompts</div>
            <ul className="space-y-2 text-[13px] leading-[20px] text-[#525252]">
              {form.prompts.map((prompt, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="font-mono-code w-4 shrink-0 text-[12px] tabular-nums text-[#737373]">{idx + 1}.</span>
                  <span className="min-w-0 break-words">{prompt}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <label className="mb-2 block text-[12px] font-medium text-[#525252]">Rating</label>
          <div className="flex items-center gap-3">
            <StarRating rating={rating} size={20} interactive onChange={setRating} />
            <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">{rating} / 5</span>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="quote" className="text-[12px] font-medium text-[#525252]">Your testimonial</label>
            <span className="font-mono-code text-[12px] tabular-nums text-[#737373]">{formatCount(quote.length)} / 2,000</span>
          </div>
          <textarea id="quote" required minLength={5} maxLength={2000} rows={4} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Share what problem this solved and what changed for your team" className={`${UI.input} px-4 py-3 leading-[22px]`} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {AUTHOR_FIELDS.map((f) => (
            <div key={f.id}>
              <label htmlFor={f.id} className="mb-2 block text-[12px] font-medium text-[#525252]">{f.label}</label>
              <input id={f.id} type={f.type} required={f.required} value={author[f.id]} onChange={(e) => setAuthor({ ...author, [f.id]: e.target.value })} placeholder={f.placeholder} className={`${UI.input} h-10`} />
            </div>
          ))}
        </div>

        {form.allowVideo && (
          <div className="rounded-[12px] border border-[#171717]/[0.08] bg-[#FAFAFA] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#525252]"><Video size={16} strokeWidth={1.5} className="text-[#737373]" />Video or voice clip (optional)</span>
              <div className="inline-flex rounded-[8px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-1 text-[12px]">
                {([{ id: "url", label: "Link", icon: Link2 }, { id: "upload", label: "Upload or record", icon: Upload }] as const).map(({ id, label, icon: Icon }) => (
                  <button key={id} type="button" onClick={() => setMediaMode(id)}
                    className={`inline-flex h-7 items-center gap-2 rounded-[4px] px-3 font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.98] ${UI.focusTight} ${mediaMode === id ? "bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)]" : "text-[#737373] hover:text-[#171717]"}`}>
                    <Icon size={16} strokeWidth={1.5} />{label}
                  </button>
                ))}
              </div>
            </div>
            {mediaMode === "url" ? (
              <input type="url" value={mediaUrl} onChange={(e) => { setMediaUrl(e.target.value); setMediaType(e.target.value.trim() ? "video" : "none"); }} placeholder="https://www.loom.com/share/..." className={`${UI.input} h-10 bg-white`} />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <label className={`${UI.btnOutline} h-9 cursor-pointer px-4 text-[13px] text-[#171717]`}>
                  <Upload size={16} strokeWidth={1.5} className="text-[#737373]" />{uploading ? "Uploading" : "Choose file"}
                  <input type="file" accept="video/mp4,video/webm,video/quicktime,audio/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadBlob(f, f.name, f.type || "video/mp4"); }} className="hidden" />
                </label>
                <button type="button" onClick={toggleVoiceRecord} className={recording ? `inline-flex h-9 items-center gap-2 rounded-[8px] bg-[#DC2626] px-4 text-[13px] font-medium text-white transition-[transform,opacity] duration-150 active:scale-[0.98] ${UI.focusTight}` : `${UI.btnOutline} h-9 px-4 text-[13px] text-[#171717]`}>
                  {recording ? <Square size={16} strokeWidth={1.5} /> : <Mic size={16} strokeWidth={1.5} className="text-[#737373]" />}
                  {recording ? "Stop recording" : "Record voice note"}
                </button>
                {mediaUrl && <span className="font-mono-code text-[12px] text-[#16A34A]">Clip attached ({mediaType})</span>}
              </div>
            )}
          </div>
        )}

        <div>
          <label htmlFor="authorHandle" className="mb-2 block text-[12px] font-medium text-[#525252]">Social handle (optional)</label>
          <input id="authorHandle" type="text" value={author.authorHandle} onChange={(e) => setAuthor({ ...author, authorHandle: e.target.value })} placeholder="@alexrivera" className={`${UI.input} h-10`} />
        </div>

        {error && <div role="alert" className="rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">{error}</div>}

        <button type="submit" disabled={submitting || uploading} style={{ backgroundColor: accent }} className={`${UI.btnPrimary} h-11 w-full px-5 text-[14px] hover:opacity-90`}>
          {submitting && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          {submitting ? "Submitting" : "Submit testimonial"}
        </button>

        <p className="text-center text-[12px] text-[#737373]">
          Submissions enter moderation before appearing publicly · Powered by <Link href="/" className={`text-[#525252] underline decoration-[#171717]/25 underline-offset-4 hover:text-[#171717] ${UI.focusTight}`}>r8</Link>
        </p>
      </form>

      <aside className="min-w-0 lg:col-span-5">
        <div className="sticky top-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#737373]">Live card preview</span>
            <span className="font-mono-code text-[12px] text-[#737373]">Pending until approved</span>
          </div>
          <TestimonialCard elevated accentColor={accent} dateOverride="Today" item={{
            rating,
            quote: quote.trim() || "Switching to r8 took less than two minutes. Our Wall of Love loads cleanly and matches our typography.",
            authorName: author.authorName.trim() || "Alex Rivera",
            authorRole: author.authorRole.trim() || "Founder",
            authorCompany: author.authorCompany.trim() || "Acme DevTools",
            authorHandle: author.authorHandle.trim(),
            authorAvatarUrl: "", source: "form", sourceUrl: "", featured: false, mediaUrl: "", mediaType: "none", createdAt: "",
          }} />
          <div className="rounded-[12px] border border-[#171717]/[0.08] bg-[#F4F4F5] p-4 text-[13px] leading-[20px] text-[#525252]">
            Every field and link is sanitized server-side before saving. No account required to share feedback.
          </div>
        </div>
      </aside>
    </div>
  );
}
