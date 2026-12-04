import crypto from "crypto";
import fsSync from "fs";
import fs from "fs/promises";
import path from "path";
import type { MediaType } from "./types";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25MB

const ALLOWED_MIME_MAP: Record<string, { ext: string; mediaType: MediaType }> = {
  "video/webm": { ext: "webm", mediaType: "video" },
  "video/mp4": { ext: "mp4", mediaType: "video" },
  "video/quicktime": { ext: "mov", mediaType: "video" },
  "audio/webm": { ext: "webm", mediaType: "audio" },
  "audio/mpeg": { ext: "mp3", mediaType: "audio" },
  "audio/mp4": { ext: "m4a", mediaType: "audio" },
  "audio/ogg": { ext: "ogg", mediaType: "audio" },
  "audio/wav": { ext: "wav", mediaType: "audio" },
};

const SAFE_UPLOAD_NAME_RE =
  /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:mp4|mov|webm|mp3|m4a|ogg|wav)$/i;

const EXT_TO_MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
};

const QUICKTIME_BOXES = new Set(["ftyp", "moov", "mdat", "wide", "free", "pnot"]);

/**
 * Verifies file header magic bytes match the claimed MIME type so polyglots,
 * HTML/SVG payloads, or executables cannot sneak past Content-Type headers.
 */
export function hasValidMagicBytes(buffer: Buffer, normalizedMime: string): boolean {
  if (buffer.byteLength < 4) return false;
  switch (normalizedMime) {
    case "video/mp4":
    case "audio/mp4":
      return buffer.byteLength >= 8 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
    case "video/quicktime":
      return (
        buffer.byteLength >= 8 &&
        QUICKTIME_BOXES.has(buffer.subarray(4, 8).toString("ascii"))
      );
    case "video/webm":
    case "audio/webm":
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    case "audio/ogg":
      return buffer.subarray(0, 4).toString("ascii") === "OggS";
    case "audio/wav":
      return (
        buffer.byteLength >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WAVE"
      );
    case "audio/mpeg":
      return (
        buffer.subarray(0, 3).toString("ascii") === "ID3" ||
        (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)
      );
    default:
      return false;
  }
}

export interface StoredMediaResult {
  url: string;
  filename: string;
  mediaType: MediaType;
  bytes: number;
  adapter: "local" | "s3";
}

export function getUploadDir(): string {
  if (process.env.R8_UPLOAD_DIR?.trim()) return process.env.R8_UPLOAD_DIR.trim();
  if (process.env.VERCEL) {
    const dir = "/tmp/r8/uploads";
    fsSync.mkdirSync(dir, { recursive: true });
    return dir;
  }
  return path.join(process.cwd(), "uploads");
}

export function getStorageAdapterMode(): "local" | "s3" {
  return process.env.R8_STORAGE_ADAPTER === "s3" && Boolean(process.env.S3_BUCKET)
    ? "s3"
    : "local";
}

export async function saveMediaUpload(file: {
  buffer: Buffer;
  mimeType: string;
}): Promise<StoredMediaResult> {
  const normalizedMime = file.mimeType.split(";")[0].trim().toLowerCase();
  const allowed = ALLOWED_MIME_MAP[normalizedMime];
  if (!allowed) {
    throw new Error(
      "Unsupported media format. Allowed: MP4, WebM, MOV video or MP3, M4A, OGG, WAV, WebM audio."
    );
  }
  if (file.buffer.byteLength === 0) throw new Error("Uploaded file is empty");
  if (file.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Media clip exceeds maximum size of 25MB");
  }
  if (!hasValidMagicBytes(file.buffer, normalizedMime)) {
    throw new Error("Uploaded file contents do not match its declared media format");
  }

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${allowed.ext}`;
  const dir = getUploadDir();
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), file.buffer);

  return {
    url: `/api/uploads/${filename}`,
    filename,
    mediaType: allowed.mediaType,
    bytes: file.buffer.byteLength,
    adapter: getStorageAdapterMode(),
  };
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (
    !filename ||
    filename.includes("\u0000") ||
    filename.includes("..") ||
    filename.includes("/") ||
    filename.includes("\\") ||
    !SAFE_UPLOAD_NAME_RE.test(filename)
  ) {
    return null;
  }
  const uploadDir = path.resolve(getUploadDir());
  const fullPath = path.resolve(uploadDir, filename);
  return fullPath.startsWith(uploadDir + path.sep) ? fullPath : null;
}

export function mimeForFilename(filename: string): string {
  return EXT_TO_MIME[path.extname(filename).toLowerCase()] ?? "application/octet-stream";
}
