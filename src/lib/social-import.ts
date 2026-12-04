import { sanitizePlainText, sanitizeQuote, sanitizeUrl } from "./sanitize";
import type { SocialImportResult, TestimonialSource } from "./types";

const X_HOSTS = new Set(["x.com", "twitter.com", "mobile.twitter.com", "fxtwitter.com", "vxtwitter.com"]);
const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&mdash;": "—",
};

export function detectSocialSource(url: string): TestimonialSource {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    if (X_HOSTS.has(host)) return "x";
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return "linkedin";
    if (host === "producthunt.com" || host.endsWith(".producthunt.com")) return "producthunt";
  } catch { /* fall through */ }
  return "manual";
}

function extractTweetInfo(url: string): { handle: string; statusId: string } | null {
  try {
    const match = new URL(url).pathname.match(/^\/([A-Za-z0-9_]{1,30})\/status(?:es)?\/(\d+)/);
    return match ? { handle: match[1], statusId: match[2] } : null;
  } catch {
    return null;
  }
}

function extractLinkedInName(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\/posts\/([^/?#]+)/i) ?? pathname.match(/\/in\/([^/?#]+)/i);
    if (!match) return "";
    return sanitizePlainText(match[1].split("_")[0].replace(/-/g, " "), 60)
      .split(" ")
      .filter(Boolean)
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  } catch {
    return "";
  }
}

function stripOEmbedHtmlToQuote(html: string): string {
  const raw = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? html;
  return sanitizeQuote(
    raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/&(?:amp|lt|gt|quot|#39|mdash);/g, (m) => HTML_ENTITIES[m] ?? m)
  );
}

const baseResult = (
  source: TestimonialSource,
  sourceUrl: string,
  overrides: Partial<SocialImportResult> = {}
): SocialImportResult => ({
  source,
  sourceUrl,
  quote: "",
  authorName: "",
  authorHandle: "",
  authorRole: "",
  authorCompany: "",
  authorAvatarUrl: "",
  fetchedLive: false,
  ...overrides,
});

export async function importFromSocialUrl(
  rawUrl: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}
): Promise<SocialImportResult> {
  const cleanUrl = sanitizeUrl(rawUrl, { allowRelativeUpload: false, fieldName: "social URL" });
  if (!cleanUrl) throw new Error("Please enter a valid http(s) social post URL");

  const source = detectSocialSource(cleanUrl);
  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 4500;

  if (source === "x") {
    const tweet = extractTweetInfo(cleanUrl);
    if (tweet) {
      try {
        const res = await fetchFn(
          `https://api.fxtwitter.com/${encodeURIComponent(tweet.handle)}/status/${encodeURIComponent(tweet.statusId)}`,
          { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json", "User-Agent": "r8-social-importer/1.0" } }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            tweet?: { text?: string; author?: { name?: string; screen_name?: string; avatar_url?: string } };
          };
          if (data.tweet?.text) {
            let authorAvatarUrl = "";
            try { authorAvatarUrl = sanitizeUrl(data.tweet.author?.avatar_url ?? ""); } catch { /* ignore */ }
            return baseResult("x", cleanUrl, {
              quote: sanitizeQuote(data.tweet.text),
              authorName: sanitizePlainText(data.tweet.author?.name || tweet.handle, 100),
              authorHandle: `@${sanitizePlainText(data.tweet.author?.screen_name || tweet.handle, 40).replace(/^@/, "")}`,
              authorAvatarUrl,
              fetchedLive: true,
            });
          }
        }
      } catch { /* fall through to oEmbed */ }

      try {
        const res = await fetchFn(
          `https://publish.twitter.com/oembed?omit_script=true&url=${encodeURIComponent(cleanUrl)}`,
          { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } }
        );
        if (res.ok) {
          const data = (await res.json()) as { author_name?: string; html?: string };
          const quote = data.html ? stripOEmbedHtmlToQuote(data.html) : "";
          if (quote) {
            return baseResult("x", cleanUrl, {
              quote,
              authorName: sanitizePlainText(data.author_name || tweet.handle, 100),
              authorHandle: `@${sanitizePlainText(tweet.handle, 40)}`,
              fetchedLive: true,
            });
          }
        }
      } catch { /* fall through */ }

      return baseResult("x", cleanUrl, {
        authorName: sanitizePlainText(tweet.handle, 100),
        authorHandle: `@${sanitizePlainText(tweet.handle, 40)}`,
        note: "Could not reach X live from this network — source badge and handle detected. Paste the post text below to finish importing.",
      });
    }
  }

  if (source === "linkedin") {
    const inferredName = extractLinkedInName(cleanUrl);
    return baseResult("linkedin", cleanUrl, {
      authorName: inferredName || "LinkedIn Member",
      authorHandle: inferredName ? `in/${inferredName.toLowerCase().replace(/\s+/g, "-")}` : "",
      note: "LinkedIn requires authentication to fetch post bodies automatically — source link verified. Paste the quote and title below.",
    });
  }

  if (source === "producthunt") {
    return baseResult("producthunt", cleanUrl, {
      authorRole: "Maker / Reviewer",
      authorCompany: "Product Hunt",
      note: "Product Hunt URL recognized — paste the review quote and maker name below to save with a Product Hunt badge.",
    });
  }

  return baseResult("manual", cleanUrl, {
    note: "External URL validated. Fill in the customer quote and author details below.",
  });
}
