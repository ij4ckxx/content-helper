import { fetchWithTimeout } from "@/lib/media/extractors/http";
import { getUrlExtension } from "@/lib/media/url";
import type { MediaInfoResult, MediaItem, MediaPlatform } from "@/types/media";

interface CobaltPickerItem {
  type?: "photo" | "video" | "gif";
  url?: string;
  thumb?: string;
}

interface CobaltResponse {
  status?: "tunnel" | "redirect" | "picker" | "error";
  url?: string;
  filename?: string;
  picker?: CobaltPickerItem[];
  error?: { code?: string };
}

export async function extractWithCobalt(
  sourceUrl: string,
  platform: MediaPlatform,
): Promise<MediaInfoResult | null> {
  const baseUrl = process.env.COBALT_API_URL?.trim();
  if (!baseUrl) return null;

  const headers: Record<string, string> = {
    accept: "application/json",
    "content-type": "application/json",
  };
  if (process.env.COBALT_API_KEY?.trim()) {
    headers.authorization = `Api-Key ${process.env.COBALT_API_KEY.trim()}`;
  }

  const endpoint = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      url: sourceUrl,
      videoQuality: "max",
      filenameStyle: "basic",
    }),
  });

  if (!response.ok) return null;
  const data = (await response.json()) as CobaltResponse;

  if ((data.status === "tunnel" || data.status === "redirect") && data.url) {
    const ext = getUrlExtension(data.filename || data.url) || "mp4";
    const isImage = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext);
    return {
      platform,
      sourceUrl,
      title: data.filename || `${platform} media`,
      sourceEngine: "cobalt",
      items: [
        {
          id: "cobalt-0",
          kind: isImage ? "image" : "video",
          thumbnailUrl: isImage ? data.url : undefined,
          formats: [
            {
              id: "cobalt-max",
              label: `Max quality · ${ext.toUpperCase()}`,
              quality: "Max",
              ext,
              mimeType: isImage ? `image/${ext === "jpg" ? "jpeg" : ext}` : `video/${ext === "mov" ? "quicktime" : ext}`,
              url: data.url,
              kind: isImage ? "image" : "video",
              hasAudio: !isImage,
              isHighest: true,
            },
          ],
        },
      ],
    };
  }

  if (data.status === "picker" && data.picker?.length) {
    const items: MediaItem[] = data.picker
      .filter((entry): entry is CobaltPickerItem & { url: string } => Boolean(entry.url))
      .map((entry, index) => {
        const isImage = entry.type === "photo";
        const ext = getUrlExtension(entry.url) || (isImage ? "jpg" : "mp4");
        return {
          id: `cobalt-picker-${index}`,
          kind: isImage ? "image" : "video",
          thumbnailUrl: entry.thumb || (isImage ? entry.url : undefined),
          formats: [
            {
              id: `cobalt-picker-${index}-max`,
              label: `Original · ${ext.toUpperCase()}`,
              quality: "Original",
              ext,
              mimeType: isImage ? `image/${ext === "jpg" ? "jpeg" : ext}` : "video/mp4",
              url: entry.url,
              kind: isImage ? "image" : "video",
              hasAudio: !isImage,
              isHighest: true,
            },
          ],
        };
      });

    if (items.length > 0) {
      return {
        platform,
        sourceUrl,
        title: `${platform} collection (${items.length} items)`,
        thumbnailUrl: items[0].thumbnailUrl,
        sourceEngine: "cobalt",
        items,
      };
    }
  }

  return null;
}
