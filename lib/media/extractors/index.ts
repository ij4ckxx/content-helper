import { extractWithCobalt } from "@/lib/media/extractors/cobalt";
import { extractDirectMedia } from "@/lib/media/extractors/direct";
import { extractFacebookMedia } from "@/lib/media/extractors/facebook";
import { extractInstagramMedia } from "@/lib/media/extractors/instagram";
import { extractPinterestMedia } from "@/lib/media/extractors/pinterest";
import { extractTelegramMedia } from "@/lib/media/extractors/telegram";
import { extractTwitterMedia } from "@/lib/media/extractors/twitter";
import { extractYouTubeMedia } from "@/lib/media/extractors/youtube";
import { detectMediaPlatform, isSafeRemoteUrl, normalizeMediaUrl } from "@/lib/media/url";
import type { MediaInfoResult, MediaPlatform } from "@/types/media";

export async function resolveMediaInfo(rawUrl: string): Promise<MediaInfoResult> {
  const sourceUrl = normalizeMediaUrl(rawUrl);
  if (!isSafeRemoteUrl(sourceUrl)) {
    throw new Error("Only public http:// or https:// links are allowed.");
  }

  const platform: MediaPlatform | null = detectMediaPlatform(sourceUrl);
  if (!platform) {
    throw new Error(
      "Unsupported link. Paste a public link from YouTube, X/Twitter, Pinterest, Instagram, Facebook, Telegram, or a direct media file (.mp4, .jpg, .png, .webp).",
    );
  }

  if (platform === "direct") {
    return extractDirectMedia(sourceUrl);
  }

  try {
    const cobaltResult = await extractWithCobalt(sourceUrl, platform);
    if (cobaltResult) return cobaltResult;
  } catch {
    // Fall back to the built-in platform extractor.
  }

  switch (platform) {
    case "twitter":
      return extractTwitterMedia(sourceUrl);
    case "pinterest":
      return extractPinterestMedia(sourceUrl);
    case "telegram":
      return extractTelegramMedia(sourceUrl);
    case "youtube":
      return extractYouTubeMedia(sourceUrl);
    case "instagram":
      return extractInstagramMedia(sourceUrl);
    case "facebook":
      return extractFacebookMedia(sourceUrl);
  }
}
