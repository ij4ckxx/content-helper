import { detectDirectMediaKind, getUrlExtension } from "@/lib/media/url";
import type { MediaInfoResult } from "@/types/media";

export async function extractDirectMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const kind = detectDirectMediaKind(sourceUrl);
  if (!kind) {
    throw new Error("The direct link does not point to a supported image, video, or audio file.");
  }

  const ext = getUrlExtension(sourceUrl) || (kind === "video" ? "mp4" : kind === "audio" ? "mp3" : "jpg");
  const pathname = new URL(sourceUrl).pathname;
  const rawName = decodeURIComponent(pathname.split("/").filter(Boolean).pop() || `media.${ext}`);
  const mimeType =
    kind === "video"
      ? `video/${ext === "mov" ? "quicktime" : ext === "m4v" ? "mp4" : ext}`
      : kind === "audio"
        ? `audio/${ext === "mp3" ? "mpeg" : ext}`
        : `image/${ext === "jpg" ? "jpeg" : ext}`;

  return {
    platform: "direct",
    sourceUrl,
    title: rawName,
    thumbnailUrl: kind === "image" ? sourceUrl : undefined,
    sourceEngine: "direct",
    items: [
      {
        id: "direct-0",
        kind,
        thumbnailUrl: kind === "image" ? sourceUrl : undefined,
        formats: [
          {
            id: "direct-original",
            label: `Original (${ext.toUpperCase()})`,
            quality: "Original",
            ext,
            mimeType,
            url: sourceUrl,
            kind,
            hasAudio: kind === "video" ? true : undefined,
            isHighest: true,
          },
        ],
      },
    ],
  };
}
