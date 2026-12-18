import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { decodeHtmlEntities, getUrlExtension } from "@/lib/media/url";
import type { MediaFormatOption, MediaInfoResult } from "@/types/media";

const INSTAGRAM_CRAWLER_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

interface InstagramVideoVersion {
  type?: number;
  url?: string;
  width?: number;
  height?: number;
}

function parseInstagramEfgMetadata(url: string): { resolution?: string; durationSeconds?: number } {
  try {
    const efg = new URL(url).searchParams.get("efg");
    if (!efg) return {};
    const decoded = JSON.parse(Buffer.from(efg, "base64").toString("utf8")) as {
      vencode_tag?: string;
      duration_s?: number;
    };
    const resMatch = decoded.vencode_tag?.match(/\.C\d+\.(\d{3,4})\./i);
    return {
      resolution: resMatch ? `${resMatch[1]}p` : undefined,
      durationSeconds: typeof decoded.duration_s === "number" ? decoded.duration_s : undefined,
    };
  } catch {
    return {};
  }
}

function extractVideoVersions(html: string): {
  formats: MediaFormatOption[];
  durationSeconds?: number;
} {
  const match = html.match(/"video_versions"\s*:\s*(\[[\s\S]*?\])/);
  if (!match?.[1]) return { formats: [] };

  let versions: InstagramVideoVersion[] = [];
  try {
    versions = JSON.parse(match[1]) as InstagramVideoVersion[];
  } catch {
    return { formats: [] };
  }

  const seen = new Set<string>();
  const formats: MediaFormatOption[] = [];
  let durationSeconds: number | undefined;

  for (let i = 0; i < versions.length; i += 1) {
    const entry = versions[i];
    if (!entry.url || seen.has(entry.url)) continue;
    seen.add(entry.url);

    const efg = parseInstagramEfgMetadata(entry.url);
    if (!durationSeconds && efg.durationSeconds) {
      durationSeconds = efg.durationSeconds;
    }

    const quality =
      entry.width && entry.height
        ? `${entry.width}×${entry.height}`
        : efg.resolution || `Stream ${formats.length + 1}`;
    const isTop = formats.length === 0;

    formats.push({
      id: `instagram-video-${entry.type ?? i}`,
      label: isTop ? `${quality} · MP4 (Highest)` : `${quality} · MP4`,
      quality,
      ext: "mp4",
      mimeType: "video/mp4",
      url: entry.url,
      kind: "video",
      width: entry.width,
      height: entry.height,
      hasAudio: true,
      isHighest: isTop,
    });
  }

  return { formats, durationSeconds };
}

function parseInstagramAuthor(title?: string, ogUrl?: string): string | undefined {
  const urlMatch = ogUrl?.match(/instagram\.com\/([^/]+)\/(?:reel|p)\//i);
  if (urlMatch?.[1] && urlMatch[1] !== "p" && urlMatch[1] !== "reel") {
    return `@${urlMatch[1]}`;
  }
  const titleMatch = title?.match(/^(.+?)\s+on\s+Instagram/i);
  return titleMatch?.[1]?.trim();
}

export async function extractInstagramMedia(sourceUrl: string): Promise<MediaInfoResult> {
  let html = "";
  const userAgents = [INSTAGRAM_CRAWLER_UA, "Twitterbot/1.0"];

  for (const userAgent of userAgents) {
    try {
      const response = await fetchWithTimeout(sourceUrl, {
        headers: {
          "user-agent": userAgent,
          accept: "text/html,application/xhtml+xml",
        },
      });
      if (!response.ok) continue;
      const body = await response.text();
      if (body.includes("video_versions") || body.includes("og:image") || body.includes("og:video")) {
        html = body;
        break;
      }
    } catch {
      // Try next user agent
    }
  }

  if (!html) {
    throw new Error(
      "Instagram did not expose downloadable media for this link. It may be private, deleted, or rate-limited on Vercel. Configure COBALT_API_URL for higher reliability.",
    );
  }

  const title = extractMetaContent(html, "og:title") || "Instagram post";
  const ogUrl = extractMetaContent(html, "og:url");
  const ogImage = extractMetaContent(html, "og:image");
  const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");
  const author = parseInstagramAuthor(title, ogUrl);

  const { formats: versionFormats, durationSeconds } = extractVideoVersions(html);
  if (versionFormats.length > 0) {
    return {
      platform: "instagram",
      sourceUrl,
      title: title.slice(0, 120),
      author,
      durationSeconds,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "instagram-video-0",
          kind: "video",
          thumbnailUrl: ogImage,
          formats: versionFormats,
        },
      ],
    };
  }

  const videoMatch = html.match(/"video_url"\s*:\s*"([^"]+)"/i);
  const videoUrl = ogVideo || (videoMatch?.[1] ? decodeHtmlEntities(videoMatch[1]) : undefined);
  if (videoUrl) {
    return {
      platform: "instagram",
      sourceUrl,
      title: title.slice(0, 120),
      author,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "instagram-video-0",
          kind: "video",
          thumbnailUrl: ogImage,
          formats: [
            {
              id: "instagram-video-orig",
              label: "Original · MP4 (Highest)",
              quality: "Original",
              ext: "mp4",
              mimeType: "video/mp4",
              url: videoUrl,
              kind: "video",
              hasAudio: true,
              isHighest: true,
            },
          ],
        },
      ],
    };
  }

  if (ogImage && !ogImage.includes("static.cdninstagram.com")) {
    const ext = getUrlExtension(ogImage) || "jpg";
    return {
      platform: "instagram",
      sourceUrl,
      title: title.slice(0, 120),
      author,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "instagram-image-0",
          kind: "image",
          thumbnailUrl: ogImage,
          formats: [
            {
              id: "instagram-image-orig",
              label: `Original · ${ext.toUpperCase()} (Highest)`,
              quality: "Original",
              ext,
              mimeType: `image/${ext === "jpg" ? "jpeg" : ext}`,
              url: ogImage,
              kind: "image",
              isHighest: true,
            },
          ],
        },
      ],
      warning:
        "Only an image preview was exposed by Instagram. If this is a Reel, configure COBALT_API_URL in Vercel as a fallback.",
    };
  }

  throw new Error(
    "Instagram did not expose downloadable media for this link. It may require login or be rate-limited on Vercel. Configure COBALT_API_URL for higher reliability.",
  );
}
