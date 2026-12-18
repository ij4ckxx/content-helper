import type { MediaPlatform, MediaPlatformInfo } from "@/types/media";

export const MEDIA_PLATFORMS: MediaPlatformInfo[] = [
  {
    id: "twitter",
    label: "Twitter / X",
    shortLabel: "X",
    support: "reliable",
    description: "Public video posts (multiple qualities) and original-resolution images.",
    exampleUrl: "https://x.com/username/status/1234567890",
    accentClass: "bg-zinc-500/12 text-foreground",
  },
  {
    id: "pinterest",
    label: "Pinterest",
    shortLabel: "Pinterest",
    support: "reliable",
    description: "Public image pins (original size) and video pins.",
    exampleUrl: "https://www.pinterest.com/pin/1234567890/",
    accentClass: "bg-rose-500/12 text-rose-500",
  },
  {
    id: "telegram",
    label: "Telegram",
    shortLabel: "Telegram",
    support: "limited",
    description: "Public channel posts (t.me/channel/id). Private groups are not accessible.",
    exampleUrl: "https://t.me/channelname/123",
    accentClass: "bg-sky-500/12 text-sky-500",
  },
  {
    id: "youtube",
    label: "YouTube",
    shortLabel: "YouTube",
    support: "partial",
    description: "Public videos & Shorts. Direct server extraction can be rate-limited on Vercel.",
    exampleUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    accentClass: "bg-red-500/12 text-red-500",
  },
  {
    id: "instagram",
    label: "Instagram",
    shortLabel: "Instagram",
    support: "partial",
    description: "Public Reels & posts (best-effort). Private accounts or login walls fail.",
    exampleUrl: "https://www.instagram.com/reel/Cxample123/",
    accentClass: "bg-fuchsia-500/12 text-fuchsia-500",
  },
  {
    id: "facebook",
    label: "Facebook",
    shortLabel: "Facebook",
    support: "partial",
    description: "Public videos & Reels (best-effort). Private or group videos require login.",
    exampleUrl: "https://www.facebook.com/watch/?v=1234567890",
    accentClass: "bg-blue-500/12 text-blue-500",
  },
  {
    id: "direct",
    label: "Direct Link",
    shortLabel: "Direct",
    support: "reliable",
    description: "Direct .mp4, .webm, .jpg, .png, .webp, or .gif file links.",
    exampleUrl: "https://example.com/media/clip.mp4",
    accentClass: "bg-emerald-500/12 text-emerald-500",
  },
];

export const PLATFORM_INFO_MAP: Record<MediaPlatform, MediaPlatformInfo> = MEDIA_PLATFORMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MediaPlatform, MediaPlatformInfo>,
);

export const DIRECT_VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v"] as const;
export const DIRECT_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "avif"] as const;
export const DIRECT_AUDIO_EXTENSIONS = ["mp3", "m4a", "wav", "ogg"] as const;

export const REQUEST_TIMEOUT_MS = 12_000;
export const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
