import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { decodeHtmlEntities, getUrlExtension } from "@/lib/media/url";
import type { MediaInfoResult } from "@/types/media";

export async function extractInstagramMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const response = await fetchWithTimeout(sourceUrl, {
    headers: { accept: "text/html,application/xhtml+xml" },
  });

  if (!response.ok) {
    throw new Error("Instagram blocked or could not load this link. Make sure the post is public.");
  }

  const html = await response.text();
  const title = extractMetaContent(html, "og:title") || "Instagram post";
  const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");
  const ogImage = extractMetaContent(html, "og:image");

  const videoMatch = html.match(/"video_url"\s*:\s*"([^"]+)"/i);
  const videoUrl = ogVideo || (videoMatch?.[1] ? decodeHtmlEntities(videoMatch[1]) : undefined);

  if (videoUrl) {
    return {
      platform: "instagram",
      sourceUrl,
      title,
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
      title,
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
      warning: "Instagram frequently limits public scraping. If the link is a Reel and only shows a cover image, attach COBALT_API_URL in Vercel.",
    };
  }

  throw new Error(
    "Instagram did not expose downloadable media for this link. It may require login or be rate-limited on Vercel. Configure COBALT_API_URL for higher reliability.",
  );
}
