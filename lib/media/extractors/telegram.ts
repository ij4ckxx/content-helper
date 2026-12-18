import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { decodeHtmlEntities, extractTelegramPostInfo, getUrlExtension } from "@/lib/media/url";
import type { MediaInfoResult, MediaItem } from "@/types/media";

export async function extractTelegramMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const post = extractTelegramPostInfo(sourceUrl);
  if (!post) {
    throw new Error(
      "Only public Telegram channel post links (like https://t.me/channelname/123) are supported. Private groups or chats cannot be accessed.",
    );
  }

  const embedUrl = `https://t.me/${encodeURIComponent(post.channel)}/${post.messageId}?embed=1&mode=tme`;
  const response = await fetchWithTimeout(embedUrl, {
    headers: { accept: "text/html,application/xhtml+xml" },
  });
  if (!response.ok) {
    throw new Error("Could not reach this public Telegram post.");
  }

  const html = await response.text();
  const titleMatch = html.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  const rawTitle = titleMatch?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const title = rawTitle ? decodeHtmlEntities(rawTitle).slice(0, 120) : `Telegram post from @${post.channel}`;

  const videoMatches = Array.from(
    html.matchAll(/<video[^>]+src=["']([^"']+)["']/gi),
    (match) => decodeHtmlEntities(match[1]),
  );
  const photoMatches = Array.from(
    html.matchAll(/class="tgme_widget_message_photo_wrap[^"]*"[^>]+style="[^"]*background-image:url\('([^']+)'\)/gi),
    (match) => decodeHtmlEntities(match[1]),
  );
  const ogImage = extractMetaContent(html, "og:image");

  const items: MediaItem[] = [];
  videoMatches.forEach((url, index) => {
    items.push({
      id: `telegram-video-${index}`,
      kind: "video",
      thumbnailUrl: photoMatches[index] || ogImage,
      formats: [
        {
          id: `telegram-video-${index}-0`,
          label: "Original · MP4 (Highest)",
          quality: "Original",
          ext: "mp4",
          mimeType: "video/mp4",
          url,
          kind: "video",
          hasAudio: true,
          isHighest: true,
        },
      ],
    });
  });

  if (items.length === 0) {
    photoMatches.forEach((url, index) => {
      const ext = getUrlExtension(url) || "jpg";
      items.push({
        id: `telegram-photo-${index}`,
        kind: "image",
        thumbnailUrl: url,
        formats: [
          {
            id: `telegram-photo-${index}-0`,
            label: `Original · ${ext.toUpperCase()} (Highest)`,
            quality: "Original",
            ext,
            mimeType: `image/${ext === "jpg" ? "jpeg" : ext}`,
            url,
            kind: "image",
            isHighest: true,
          },
        ],
      });
    });
  }

  if (items.length === 0) {
    throw new Error(
      "No downloadable media found in this Telegram post. It may be private, text-only, or larger than Telegram allows in public embeds.",
    );
  }

  return {
    platform: "telegram",
    sourceUrl,
    title,
    author: `@${post.channel}`,
    thumbnailUrl: items[0].thumbnailUrl,
    sourceEngine: "platform",
    items,
  };
}
