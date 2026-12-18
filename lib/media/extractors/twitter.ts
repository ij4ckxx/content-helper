import { fetchWithTimeout } from "@/lib/media/extractors/http";
import { extractTwitterStatusInfo, getUrlExtension } from "@/lib/media/url";
import type { MediaFormatOption, MediaInfoResult, MediaItem } from "@/types/media";

interface FxTwitterVariant {
  url?: string;
  bitrate?: number;
  content_type?: string;
}

interface FxTwitterMediaEntry {
  url?: string;
  thumbnail_url?: string;
  width?: number;
  height?: number;
  type?: string;
  duration?: number;
  variants?: FxTwitterVariant[];
}

interface FxTwitterResponse {
  code?: number;
  message?: string;
  tweet?: {
    text?: string;
    author?: { name?: string; screen_name?: string };
    media?: {
      all?: FxTwitterMediaEntry[];
      videos?: FxTwitterMediaEntry[];
      photos?: FxTwitterMediaEntry[];
    };
  };
}

function buildVideoFormats(entry: FxTwitterMediaEntry, index: number): MediaFormatOption[] {
  const mp4Variants = (entry.variants ?? [])
    .filter((variant) => variant.url && (!variant.content_type || variant.content_type.includes("mp4")))
    .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));

  if (mp4Variants.length > 0) {
    const seen = new Set<string>();
    const formats: MediaFormatOption[] = [];
    for (let i = 0; i < mp4Variants.length; i += 1) {
      const variant = mp4Variants[i];
      if (!variant.url || seen.has(variant.url)) continue;
      seen.add(variant.url);
      const kbps = variant.bitrate ? `${Math.round(variant.bitrate / 1000)} kbps` : `Stream ${i + 1}`;
      const isTop = formats.length === 0;
      const resolutionMatch = variant.url.match(/\/(\d{3,4}x\d{3,4})\//);
      const qualityLabel = resolutionMatch ? resolutionMatch[1] : kbps;
      formats.push({
        id: `twitter-video-${index}-${i}`,
        label: isTop ? `${qualityLabel} · MP4 (Highest)` : `${qualityLabel} · MP4`,
        quality: qualityLabel,
        ext: "mp4",
        mimeType: "video/mp4",
        url: variant.url,
        kind: "video",
        width: entry.width,
        height: entry.height,
        hasAudio: true,
        isHighest: isTop,
      });
    }
    return formats;
  }

  if (!entry.url) return [];
  return [
    {
      id: `twitter-video-${index}-0`,
      label: entry.width && entry.height ? `${entry.width}×${entry.height} · MP4 (Highest)` : "Highest · MP4",
      quality: entry.width && entry.height ? `${entry.width}×${entry.height}` : "Highest",
      ext: "mp4",
      mimeType: "video/mp4",
      url: entry.url,
      kind: "video",
      width: entry.width,
      height: entry.height,
      hasAudio: true,
      isHighest: true,
    },
  ];
}

function buildPhotoFormats(entry: FxTwitterMediaEntry, index: number): MediaFormatOption[] {
  if (!entry.url) return [];
  const ext = getUrlExtension(entry.url) || "jpg";
  const origUrl = entry.url.includes("pbs.twimg.com") && !entry.url.includes("name=")
    ? `${entry.url}${entry.url.includes("?") ? "&" : "?"}name=orig`
    : entry.url;

  return [
    {
      id: `twitter-photo-${index}-orig`,
      label: entry.width && entry.height ? `${entry.width}×${entry.height} · Original` : `Original · ${ext.toUpperCase()}`,
      quality: "Original",
      ext,
      mimeType: `image/${ext === "jpg" ? "jpeg" : ext}`,
      url: origUrl,
      kind: "image",
      width: entry.width,
      height: entry.height,
      isHighest: true,
    },
  ];
}

export async function extractTwitterMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const info = extractTwitterStatusInfo(sourceUrl);
  if (!info) {
    throw new Error("Could not find a valid X/Twitter post ID in that link.");
  }

  const apiUrl = `https://api.fxtwitter.com/${encodeURIComponent(info.username)}/status/${info.statusId}`;
  const response = await fetchWithTimeout(apiUrl, { headers: { accept: "application/json" } });
  if (!response.ok) {
    throw new Error("X/Twitter post could not be fetched. Make sure it is public and exists.");
  }

  const data = (await response.json()) as FxTwitterResponse;
  const tweet = data.tweet;
  if (!tweet) {
    throw new Error(data.message || "No public media found for this X/Twitter post.");
  }

  const mediaEntries = tweet.media?.all ?? [
    ...(tweet.media?.videos ?? []),
    ...(tweet.media?.photos ?? []),
  ];

  const items: MediaItem[] = [];
  let durationSeconds: number | undefined;

  for (let i = 0; i < mediaEntries.length; i += 1) {
    const entry = mediaEntries[i];
    const isVideo = entry.type === "video" || entry.type === "gif" || Boolean(entry.variants?.length);
    const formats = isVideo ? buildVideoFormats(entry, i) : buildPhotoFormats(entry, i);
    if (formats.length === 0) continue;
    if (entry.duration && !durationSeconds) durationSeconds = entry.duration;

    items.push({
      id: `twitter-${i}`,
      kind: isVideo ? "video" : "image",
      thumbnailUrl: entry.thumbnail_url || (!isVideo ? entry.url : undefined),
      formats,
    });
  }

  if (items.length === 0) {
    throw new Error("This X/Twitter post does not contain downloadable photos or videos.");
  }

  return {
    platform: "twitter",
    sourceUrl,
    title: (tweet.text || `Post by @${info.username}`).slice(0, 120),
    author: tweet.author?.screen_name ? `@${tweet.author.screen_name}` : `@${info.username}`,
    durationSeconds,
    thumbnailUrl: items[0].thumbnailUrl,
    sourceEngine: "platform",
    items,
  };
}
