import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { extractYouTubeVideoId } from "@/lib/media/url";
import type { MediaFormatOption, MediaInfoResult } from "@/types/media";

interface YouTubePlayerFormat {
  url?: string;
  mimeType?: string;
  qualityLabel?: string;
  width?: number;
  height?: number;
  contentLength?: string;
  bitrate?: number;
  audioQuality?: string;
}

interface YouTubePlayerResponse {
  videoDetails?: {
    title?: string;
    author?: string;
    lengthSeconds?: string;
    thumbnail?: { thumbnails?: Array<{ url?: string; width?: number }> };
  };
  streamingData?: {
    formats?: YouTubePlayerFormat[];
    adaptiveFormats?: YouTubePlayerFormat[];
  };
  playabilityStatus?: {
    status?: string;
    reason?: string;
  };
}

function parseMimeExt(mimeType = ""): string {
  if (mimeType.includes("video/webm")) return "webm";
  if (mimeType.includes("video/mp4")) return "mp4";
  if (mimeType.includes("audio/mp4")) return "m4a";
  if (mimeType.includes("audio/webm")) return "webm";
  return "mp4";
}

function mapYouTubeFormats(response: YouTubePlayerResponse): MediaFormatOption[] {
  const progressive = (response.streamingData?.formats ?? [])
    .filter((format) => Boolean(format.url))
    .sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.bitrate ?? 0) - (a.bitrate ?? 0));

  const formats: MediaFormatOption[] = progressive.map((format, index) => {
    const ext = parseMimeExt(format.mimeType);
    const quality = format.qualityLabel || (format.height ? `${format.height}p` : `Stream ${index + 1}`);
    const mimeType = (format.mimeType || "video/mp4").split(";")[0];
    return {
      id: `yt-prog-${index}-${quality}`,
      label: index === 0 ? `${quality} · ${ext.toUpperCase()} (Highest with audio)` : `${quality} · ${ext.toUpperCase()}`,
      quality,
      ext,
      mimeType,
      url: format.url as string,
      kind: "video",
      width: format.width,
      height: format.height,
      fileSizeBytes: format.contentLength ? Number(format.contentLength) : undefined,
      hasAudio: true,
      isHighest: index === 0,
    };
  });

  const bestAudio = (response.streamingData?.adaptiveFormats ?? [])
    .filter((format) => Boolean(format.url) && format.mimeType?.startsWith("audio/"))
    .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];

  if (bestAudio?.url) {
    const ext = parseMimeExt(bestAudio.mimeType);
    formats.push({
      id: "yt-audio-best",
      label: `Audio only · ${ext.toUpperCase()}`,
      quality: "Audio only",
      ext,
      mimeType: (bestAudio.mimeType || "audio/mp4").split(";")[0],
      url: bestAudio.url,
      kind: "audio",
      fileSizeBytes: bestAudio.contentLength ? Number(bestAudio.contentLength) : undefined,
      hasAudio: true,
      isHighest: formats.length === 0,
    });
  }

  return formats;
}

async function fetchYouTubeOEmbed(sourceUrl: string): Promise<{ title?: string; author?: string; thumbnailUrl?: string }> {
  try {
    const response = await fetchWithTimeout(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(sourceUrl)}&format=json`,
      { headers: { accept: "application/json" } },
      6000,
    );
    if (!response.ok) return {};
    const data = (await response.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    return {
      title: data.title,
      author: data.author_name,
      thumbnailUrl: data.thumbnail_url,
    };
  } catch {
    return {};
  }
}

export async function extractYouTubeMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const videoId = extractYouTubeVideoId(sourceUrl);
  if (!videoId) {
    throw new Error("Could not find a valid YouTube video ID in that link.");
  }

  const playerResponse = await fetchWithTimeout("https://www.youtube.com/youtubei/v1/player", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      context: {
        client: {
          clientName: "ANDROID",
          clientVersion: "20.10.38",
          androidSdkVersion: 34,
          hl: "en",
          gl: "US",
        },
      },
      videoId,
    }),
  });

  if (playerResponse.ok) {
    const data = (await playerResponse.json()) as YouTubePlayerResponse;
    const formats = mapYouTubeFormats(data);
    const thumbnails = data.videoDetails?.thumbnail?.thumbnails ?? [];
    const thumbnailUrl = thumbnails[thumbnails.length - 1]?.url;

    if (formats.length > 0) {
      return {
        platform: "youtube",
        sourceUrl,
        title: data.videoDetails?.title || `YouTube video (${videoId})`,
        author: data.videoDetails?.author,
        durationSeconds: data.videoDetails?.lengthSeconds ? Number(data.videoDetails.lengthSeconds) : undefined,
        thumbnailUrl,
        sourceEngine: "platform",
        items: [
          {
            id: `yt-${videoId}`,
            kind: formats[0].kind,
            thumbnailUrl,
            formats,
          },
        ],
        warning:
          "Vercel serverless runs without ffmpeg, so only direct progressive streams (with audio) and audio-only streams are shown.",
      };
    }

    if (data.playabilityStatus?.reason) {
      throw new Error(
        `YouTube blocked direct extraction: ${data.playabilityStatus.reason}. Configure COBALT_API_URL in Vercel for reliable YouTube downloads.`,
      );
    }
  }

  const oembed = await fetchYouTubeOEmbed(sourceUrl);
  const label = oembed.title ? ` (${oembed.title})` : "";
  throw new Error(
    `YouTube did not expose direct downloadable streams from this server${label}. Configure COBALT_API_URL on Vercel or run locally with yt-dlp for full 1080p/4K support.`,
  );
}

export async function extractYouTubeThumbnailFallback(sourceUrl: string): Promise<string | undefined> {
  const videoId = extractYouTubeVideoId(sourceUrl);
  if (!videoId) return undefined;
  try {
    const html = await (await fetchWithTimeout(`https://www.youtube.com/watch?v=${videoId}`)).text();
    return extractMetaContent(html, "og:image");
  } catch {
    return undefined;
  }
}
