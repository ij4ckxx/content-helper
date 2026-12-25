import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { extractYouTubePlaylistId, extractYouTubeVideoId } from "@/lib/media/url";
import type { MediaFormatOption, MediaInfoResult, MediaItem } from "@/types/media";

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

const MAX_PLAYLIST_ITEMS = 10;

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

  // Include top adaptive video formats (video-only) when progressive streams are missing
  if (formats.length === 0) {
    const seenRes = new Set<string>();
    const adaptiveVideos = (response.streamingData?.adaptiveFormats ?? [])
      .filter((format) => Boolean(format.url) && format.mimeType?.startsWith("video/mp4"))
      .sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.bitrate ?? 0) - (a.bitrate ?? 0));

    for (const format of adaptiveVideos) {
      const quality = format.qualityLabel || (format.height ? `${format.height}p` : "Video");
      if (seenRes.has(quality)) continue;
      seenRes.add(quality);
      const isTop = formats.length === 0;
      formats.push({
        id: `yt-adap-video-${quality}-${formats.length}`,
        label: isTop
          ? `${quality} · MP4 (Video only · Highest)`
          : `${quality} · MP4 (Video only)`,
        quality,
        ext: "mp4",
        mimeType: "video/mp4",
        url: format.url as string,
        kind: "video",
        width: format.width,
        height: format.height,
        fileSizeBytes: format.contentLength ? Number(format.contentLength) : undefined,
        hasAudio: false,
        isHighest: isTop,
      });
      if (formats.length >= 4) break;
    }
  }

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

async function fetchYouTubePlayer(videoId: string): Promise<YouTubePlayerResponse | null> {
  const response = await fetchWithTimeout("https://www.youtube.com/youtubei/v1/player", {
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

  if (!response.ok) return null;
  return (await response.json()) as YouTubePlayerResponse;
}

async function extractYouTubePlaylist(sourceUrl: string, playlistId: string): Promise<MediaInfoResult> {
  const response = await fetchWithTimeout(
    `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
    { headers: { accept: "text/html", "accept-language": "en-US,en;q=0.9" } },
  );
  if (!response.ok) {
    throw new Error("Could not load this YouTube playlist. Make sure it is public or unlisted.");
  }

  const html = await response.text();
  const title = extractMetaContent(html, "og:title") || "YouTube playlist";
  const allIds = Array.from(
    new Set(Array.from(html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g), (m) => m[1])),
  );

  if (allIds.length === 0) {
    throw new Error("No public videos were found in this YouTube playlist.");
  }

  const targetIds = allIds.slice(0, MAX_PLAYLIST_ITEMS);
  const settled = await Promise.allSettled(
    targetIds.map(async (videoId): Promise<MediaItem | null> => {
      const data = await fetchYouTubePlayer(videoId);
      if (!data) return null;
      const formats = mapYouTubeFormats(data);
      if (formats.length === 0) return null;
      const thumbnails = data.videoDetails?.thumbnail?.thumbnails ?? [];
      return {
        id: `yt-${videoId}`,
        kind: formats[0].kind,
        thumbnailUrl: thumbnails[thumbnails.length - 1]?.url,
        formats,
      };
    }),
  );

  const items = settled
    .filter((entry): entry is PromiseFulfilledResult<MediaItem | null> => entry.status === "fulfilled")
    .map((entry) => entry.value)
    .filter((item): item is MediaItem => item !== null);

  if (items.length === 0) {
    throw new Error("Could not extract downloadable streams from this YouTube playlist.");
  }

  const truncatedNote =
    allIds.length > MAX_PLAYLIST_ITEMS
      ? ` Showing first ${MAX_PLAYLIST_ITEMS} of ${allIds.length} videos for fast loading.`
      : "";

  return {
    platform: "youtube",
    sourceUrl,
    title,
    thumbnailUrl: items[0].thumbnailUrl,
    sourceEngine: "platform",
    items,
    warning: `Playlist detected.${truncatedNote} Vercel runs without ffmpeg, so adaptive video-only streams and audio-only streams are provided.`,
  };
}

export async function extractYouTubeMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const videoId = extractYouTubeVideoId(sourceUrl);
  if (!videoId) {
    const playlistId = extractYouTubePlaylistId(sourceUrl);
    if (playlistId) {
      return extractYouTubePlaylist(sourceUrl, playlistId);
    }
    throw new Error("Could not find a valid YouTube video or playlist ID in that link.");
  }

  const data = await fetchYouTubePlayer(videoId);
  if (data) {
    const formats = mapYouTubeFormats(data);
    const thumbnails = data.videoDetails?.thumbnail?.thumbnails ?? [];
    const thumbnailUrl = thumbnails[thumbnails.length - 1]?.url;

    if (formats.length > 0) {
      const hasProgressive = formats.some((f) => f.kind === "video" && f.hasAudio);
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
        warning: hasProgressive
          ? undefined
          : "YouTube did not return a combined video+audio stream for this video. Video-only MP4 and Audio-only M4A streams are available (Vercel runs without ffmpeg).",
      };
    }

    if (data.playabilityStatus?.reason) {
      throw new Error(
        `YouTube blocked direct extraction: ${data.playabilityStatus.reason}. Configure COBALT_API_URL in Vercel for reliable YouTube downloads.`,
      );
    }
  }

  throw new Error(
    "YouTube did not expose direct downloadable streams from this server. Configure COBALT_API_URL on Vercel or run locally with yt-dlp for full 1080p/4K support.",
  );
}
