import { sanitizePlainText, sanitizeQuote, sanitizeUrl } from "./sanitize";
import type { SocialImportResult, TestimonialSource } from "./types";

export function detectSocialSource(url: string): TestimonialSource {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (
      host === "x.com" ||
      host === "twitter.com" ||
      host === "mobile.twitter.com" ||
      host === "fxtwitter.com" ||
      host === "vxtwitter.com"
    ) {
      return "x";
    }
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
      return "linkedin";
    }
    if (host === "producthunt.com" || host.endsWith(".producthunt.com")) {
      return "producthunt";
    }
    return "manual";
  } catch {
    return "manual";
  }
}

function extractTweetInfo(url: string): { handle: string; statusId: string } | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/^\/([A-Za-z0-9_]{1,30})\/status(?:es)?\/(\d+)/);
    if (!match) return null;
    return { handle: match[1], statusId: match[2] };
  } catch {
    return null;
  }
}

function extractLinkedInHandle(url: string): string {
  try {
    const parsed = new URL(url);
    const postMatch = parsed.pathname.match(/\/posts\/([^/?#]+)/i);
    if (postMatch) {
      const slugPart = postMatch[1].split("_")[0];
      return sanitizePlainText(slugPart.replace(/-/g, " "), 60);
    }
    const inMatch = parsed.pathname.match(/\/in\/([^/?#]+)/i);
    if (inMatch) {
      return sanitizePlainText(inMatch[1].replace(/-/g, " "), 60);
    }
  } catch {
    // ignore
  }
  return "";
}

function stripOEmbedHtmlToQuote(html: string): string {
  // Twitter oEmbed wraps tweet body inside <p ...>...</p>
  const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const raw = pMatch ? pMatch[1] : html;
  return sanitizeQuote(
    raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&mdash;/g, "—")
  );
}

/**
 * Fetches & parses a social post URL (X/Twitter via fxtwitter + publish.twitter.com oEmbed fallback,
 * LinkedIn / Product Hunt URL parser + structured manual fallback).
 * Always sanitizes every extracted field and validates all URLs.
 */
export async function importFromSocialUrl(
  rawUrl: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}
): Promise<SocialImportResult> {
  const cleanUrl = sanitizeUrl(rawUrl, {
    allowRelativeUpload: false,
    fieldName: "social URL",
  });

  if (!cleanUrl) {
    throw new Error("Please enter a valid http(s) social post URL");
  }

  const source = detectSocialSource(cleanUrl);
  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 4500;

  if (source === "x") {
    const tweet = extractTweetInfo(cleanUrl);
    if (tweet) {
      // 1. Try fxtwitter JSON API (fast, rich author + avatar + full text)
      try {
        const res = await fetchFn(
          `https://api.fxtwitter.com/${encodeURIComponent(tweet.handle)}/status/${encodeURIComponent(tweet.statusId)}`,
          {
            signal: AbortSignal.timeout(timeoutMs),
            headers: { Accept: "application/json", "User-Agent": "r8-social-importer/1.0" },
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            tweet?: {
              text?: string;
              author?: {
                name?: string;
                screen_name?: string;
                avatar_url?: string;
              };
            };
          };
          if (data.tweet?.text) {
            let avatar = "";
            try {
              avatar = sanitizeUrl(data.tweet.author?.avatar_url ?? "");
            } catch {
              avatar = "";
            }
            return {
              source: "x",
              sourceUrl: cleanUrl,
              quote: sanitizeQuote(data.tweet.text),
              authorName: sanitizePlainText(data.tweet.author?.name || tweet.handle, 100),
              authorHandle: `@${sanitizePlainText(
                data.tweet.author?.screen_name || tweet.handle,
                40
              ).replace(/^@/, "")}`,
              authorRole: "",
              authorCompany: "",
              authorAvatarUrl: avatar,
              fetchedLive: true,
            };
          }
        }
      } catch {
        // Fall through to official oEmbed
      }

      // 2. Fallback to Twitter oEmbed API
      try {
        const oembedUrl = `https://publish.twitter.com/oembed?omit_script=true&url=${encodeURIComponent(cleanUrl)}`;
        const res = await fetchFn(oembedUrl, {
          signal: AbortSignal.timeout(timeoutMs),
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            author_name?: string;
            html?: string;
          };
          const quote = data.html ? stripOEmbedHtmlToQuote(data.html) : "";
          if (quote) {
            return {
              source: "x",
              sourceUrl: cleanUrl,
              quote,
              authorName: sanitizePlainText(data.author_name || tweet.handle, 100),
              authorHandle: `@${sanitizePlainText(tweet.handle, 40)}`,
              authorRole: "",
              authorCompany: "",
              authorAvatarUrl: "",
              fetchedLive: true,
            };
          }
        }
      } catch {
        // Fall through to structured manual editor prefill
      }

      return {
        source: "x",
        sourceUrl: cleanUrl,
        quote: "",
        authorName: sanitizePlainText(tweet.handle, 100),
        authorHandle: `@${sanitizePlainText(tweet.handle, 40)}`,
        authorRole: "",
        authorCompany: "",
        authorAvatarUrl: "",
        fetchedLive: false,
        note: "Could not reach X live from this network — source badge and handle detected. Paste the post text below to finish importing.",
      };
    }
  }

  if (source === "linkedin") {
    const inferredName = extractLinkedInHandle(cleanUrl)
      .split(" ")
      .filter(Boolean)
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    return {
      source: "linkedin",
      sourceUrl: cleanUrl,
      quote: "",
      authorName: inferredName || "LinkedIn Member",
      authorHandle: inferredName ? `in/${inferredName.toLowerCase().replace(/\s+/g, "-")}` : "",
      authorRole: "",
      authorCompany: "",
      authorAvatarUrl: "",
      fetchedLive: false,
      note: "LinkedIn requires authentication to fetch post bodies automatically — source link verified. Paste the quote and title below.",
    };
  }

  if (source === "producthunt") {
    return {
      source: "producthunt",
      sourceUrl: cleanUrl,
      quote: "",
      authorName: "",
      authorHandle: "",
      authorRole: "Maker / Reviewer",
      authorCompany: "Product Hunt",
      authorAvatarUrl: "",
      fetchedLive: false,
      note: "Product Hunt URL recognized — paste the review quote and maker name below to save with a Product Hunt badge.",
    };
  }

  return {
    source: "manual",
    sourceUrl: cleanUrl,
    quote: "",
    authorName: "",
    authorHandle: "",
    authorRole: "",
    authorCompany: "",
    authorAvatarUrl: "",
    fetchedLive: false,
    note: "External URL validated. Fill in the customer quote and author details below.",
  };
}
