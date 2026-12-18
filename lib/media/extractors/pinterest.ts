import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { decodeHtmlEntities, getUrlExtension } from "@/lib/media/url";
import type { MediaFormatOption, MediaInfoResult } from "@/types/media";

function upgradePinterestImageUrl(url: string): string {
  return url.replace(/\/\d+x\d*\//, "/originals/");
}

export async function extractPinterestMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const response = await fetchWithTimeout(sourceUrl, {
    headers: { accept: "text/html,application/xhtml+xml" },
  });
  if (!response.ok) {
    throw new Error("Pinterest pin could not be loaded. Make sure the pin link is public.");
  }

  const html = await response.text();
  const title = extractMetaContent(html, "og:title") || "Pinterest pin";
  const ogImage = extractMetaContent(html, "og:image");
  const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");

  const videoMatches = Array.from(
    html.matchAll(/https?:\/\/v\d*\.pinimg\.com\/videos\/[^"'\\\s]+\.mp4/gi),
    (match) => decodeHtmlEntities(match[0]),
  );
  const uniqueVideos = Array.from(new Set([ogVideo, ...videoMatches].filter((v): v is string => Boolean(v && v.includes(".mp4")))));

  if (uniqueVideos.length > 0) {
    const formats: MediaFormatOption[] = uniqueVideos.map((url, index) => ({
      id: `pinterest-video-${index}`,
      label: index === 0 ? "Original · MP4 (Highest)" : `Alternate ${index} · MP4`,
      quality: index === 0 ? "Original" : `Alt ${index}`,
      ext: "mp4",
      mimeType: "video/mp4",
      url,
      kind: "video",
      hasAudio: true,
      isHighest: index === 0,
    }));

    return {
      platform: "pinterest",
      sourceUrl,
      title,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "pinterest-0",
          kind: "video",
          thumbnailUrl: ogImage,
          formats,
        },
      ],
    };
  }

  if (ogImage) {
    const originalUrl = upgradePinterestImageUrl(ogImage);
    const ext = getUrlExtension(originalUrl) || "jpg";
    const formats: MediaFormatOption[] = [
      {
        id: "pinterest-image-orig",
        label: `Original · ${ext.toUpperCase()} (Highest)`,
        quality: "Original",
        ext,
        mimeType: `image/${ext === "jpg" ? "jpeg" : ext}`,
        url: originalUrl,
        kind: "image",
        isHighest: true,
      },
    ];
    if (originalUrl !== ogImage) {
      formats.push({
        id: "pinterest-image-preview",
        label: `Standard · ${ext.toUpperCase()}`,
        quality: "Standard",
        ext,
        mimeType: `image/${ext === "jpg" ? "jpeg" : ext}`,
        url: ogImage,
        kind: "image",
      });
    }

    return {
      platform: "pinterest",
      sourceUrl,
      title,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "pinterest-0",
          kind: "image",
          thumbnailUrl: ogImage,
          formats,
        },
      ],
    };
  }

  throw new Error("Could not find downloadable media on this Pinterest pin.");
}
