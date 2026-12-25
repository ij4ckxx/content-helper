import {
  DIRECT_AUDIO_EXTENSIONS,
  DIRECT_IMAGE_EXTENSIONS,
  DIRECT_VIDEO_EXTENSIONS,
} from "@/constants/media";
import type { MediaKind, MediaPlatform } from "@/types/media";

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\./,
  /^\[?::1\]?$/i,
  /^\[?fc/i,
  /^\[?fd/i,
  /^\[?fe80/i,
];

export function normalizeMediaUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https links are supported.");
  }
  return parsed.toString();
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized) return true;
  if (normalized.endsWith(".local") || normalized.endsWith(".internal")) return true;
  return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function isSafeRemoteUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return !isPrivateOrLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function getUrlExtension(rawUrl: string): string {
  try {
    const pathname = new URL(rawUrl).pathname;
    const match = pathname.match(/\.([a-z0-9]{2,5})$/i);
    return match ? match[1].toLowerCase() : "";
  } catch {
    return "";
  }
}

export function detectDirectMediaKind(rawUrl: string): MediaKind | null {
  const ext = getUrlExtension(rawUrl);
  if ((DIRECT_VIDEO_EXTENSIONS as readonly string[]).includes(ext)) return "video";
  if ((DIRECT_IMAGE_EXTENSIONS as readonly string[]).includes(ext)) return "image";
  if ((DIRECT_AUDIO_EXTENSIONS as readonly string[]).includes(ext)) return "audio";
  return null;
}

export function detectMediaPlatform(rawUrl: string): MediaPlatform | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");

  if (
    host === "youtube.com" ||
    host === "youtu.be" ||
    host === "music.youtube.com" ||
    host.endsWith(".youtube.com")
  ) {
    return "youtube";
  }
  if (host === "instagram.com" || host === "instagr.am" || host.endsWith(".instagram.com")) {
    return "instagram";
  }
  if (host === "pinterest.com" || host === "pin.it" || host.endsWith(".pinterest.com")) {
    return "pinterest";
  }
  if (
    host === "twitter.com" ||
    host === "x.com" ||
    host === "fxtwitter.com" ||
    host === "vxtwitter.com" ||
    host === "mobile.twitter.com" ||
    host === "mobile.x.com"
  ) {
    return "twitter";
  }
  if (
    host === "facebook.com" ||
    host === "fb.watch" ||
    host === "fb.com" ||
    host.endsWith(".facebook.com")
  ) {
    return "facebook";
  }
  if (host === "t.me" || host === "telegram.me" || host === "telegram.dog") {
    return "telegram";
  }
  if (detectDirectMediaKind(rawUrl)) {
    return "direct";
  }

  return null;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    const vParam = parsed.searchParams.get("v");
    if (vParam && /^[a-zA-Z0-9_-]{6,15}$/.test(vParam)) return vParam;

    const match = parsed.pathname.match(/\/(?:shorts|embed|live|v)\/([a-zA-Z0-9_-]{6,15})/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function extractYouTubePlaylistId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const listParam = parsed.searchParams.get("list");
    if (listParam && /^[a-zA-Z0-9_-]{10,64}$/.test(listParam)) {
      return listParam;
    }
    return null;
  } catch {
    return null;
  }
}

export function extractTwitterStatusInfo(
  rawUrl: string,
): { username: string; statusId: string } | null {
  try {
    const parsed = new URL(rawUrl);
    const match = parsed.pathname.match(/^\/([^/]+)\/status\/(\d+)/i);
    if (!match) return null;
    return { username: match[1], statusId: match[2] };
  } catch {
    return null;
  }
}

export function extractTelegramPostInfo(
  rawUrl: string,
): { channel: string; messageId: string } | null {
  try {
    const parsed = new URL(rawUrl);
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length >= 3 && parts[0] === "s" && /^\d+$/.test(parts[2])) {
      return { channel: parts[1], messageId: parts[2] };
    }
    if (parts.length >= 2 && parts[0] !== "c" && /^\d+$/.test(parts[1])) {
      return { channel: parts[0], messageId: parts[1] };
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeFilename(rawName: string, fallbackExt = "mp4"): string {
  const cleaned = rawName
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.\-]+|[.\-]+$/g, "")
    .slice(0, 100);

  if (!cleaned) return `media-download.${fallbackExt}`;
  if (/\.[a-z0-9]{2,5}$/i.test(cleaned)) return cleaned;
  return `${cleaned}.${fallbackExt}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/\\u002F/gi, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\\//g, "/");
}
