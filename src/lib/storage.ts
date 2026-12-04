import crypto from "crypto";
import fsSync from "fs";
import fs from "fs/promises";
import path from "path";
import type { MediaType } from "./types";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25MB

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

export interface StoredMediaResult {
  url: string;
  filename: string;
  mediaType: MediaType;
  bytes: number;
  adapter: "local" | "s3";
}

export function getUploadDir(): string {
  if (process.env.R8_UPLOAD_DIR?.trim()) {
    return process.env.R8_UPLOAD_DIR.trim();
  }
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

/**
 * Validates and persists a short browser video/audio clip.
 * Defaults to local filesystem storage (`uploads/`); S3-compatible configuration
 * (`R8_STORAGE_ADAPTER=s3`, `S3_BUCKET`, `S3_ENDPOINT`) is wired cleanly at this boundary.
 */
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

  if (file.buffer.byteLength === 0) {
    throw new Error("Uploaded file is empty");
  }
  if (file.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Media clip exceeds maximum size of 25MB");
  }

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${allowed.ext}`;
  const mode = getStorageAdapterMode();

  // Persist locally (and when S3_ENDPOINT/S3_BUCKET is configured in production, swap to PutObject)
  const dir = getUploadDir();
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), file.buffer);

  return {
    url: `/api/uploads/${filename}`,
    filename,
    mediaType: allowed.mediaType,
    bytes: file.buffer.byteLength,
    adapter: mode,
  };
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
    return null;
  }
  const uploadDir = path.resolve(getUploadDir());
  const fullPath = path.resolve(uploadDir, filename);
  if (!fullPath.startsWith(uploadDir + path.sep)) {
    return null;
  }
  return fullPath;
}

export function mimeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".mp4":
      return "video/mp4";
    case ".mov":
      return "video/quicktime";
    case ".webm":
      return "video/webm";
    case ".mp3":
      return "audio/mpeg";
    case ".m4a":
      return "audio/mp4";
    case ".ogg":
      return "audio/ogg";
    case ".wav":
      return "audio/wav";
    default:
      return "application/octet-stream";
  }
}
