import { extractMetaContent, fetchWithTimeout } from "@/lib/media/extractors/http";
import { decodeHtmlEntities, getUrlExtension } from "@/lib/media/url";
import type { MediaFormatOption, MediaInfoResult } from "@/types/media";

const FACEBOOK_CRAWLER_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

export async function extractFacebookMedia(sourceUrl: string): Promise<MediaInfoResult> {
  const response = await fetchWithTimeout(sourceUrl, {
    headers: {
      "user-agent": FACEBOOK_CRAWLER_UA,
      accept: "text/html,application/xhtml+xml",
    },
  });

  if (!response.ok) {
    throw new Error("Facebook could not load this link. Make sure the video or post is public.");
  }

  const html = await response.text();
  const title = extractMetaContent(html, "og:title") || "Facebook media";
  const ogImage = extractMetaContent(html, "og:image");
  const ogVideo = extractMetaContent(html, "og:video") || extractMetaContent(html, "og:video:secure_url");

  const hdMatch = html.match(/"browser_native_hd_url"\s*:\s*"([^"]+)"/i) || html.match(/"hd_src"\s*:\s*"([^"]+)"/i);
  const sdMatch = html.match(/"browser_native_sd_url"\s*:\s*"([^"]+)"/i) || html.match(/"sd_src"\s*:\s*"([^"]+)"/i);

  const hdUrl = hdMatch?.[1] ? decodeHtmlEntities(hdMatch[1]) : undefined;
  const sdUrl = sdMatch?.[1] ? decodeHtmlEntities(sdMatch[1]) : ogVideo;

  const formats: MediaFormatOption[] = [];
  if (hdUrl) {
    formats.push({
      id: "fb-hd",
      label: "HD · MP4 (Highest)",
      quality: "HD",
      ext: "mp4",
      mimeType: "video/mp4",
      url: hdUrl,
      kind: "video",
      hasAudio: true,
      isHighest: true,
    });
  }
  if (sdUrl && sdUrl !== hdUrl) {
    formats.push({
      id: "fb-sd",
      label: formats.length === 0 ? "Standard · MP4 (Highest)" : "SD · MP4",
      quality: "SD",
      ext: "mp4",
      mimeType: "video/mp4",
      url: sdUrl,
      kind: "video",
      hasAudio: true,
      isHighest: formats.length === 0,
    });
  }

  if (formats.length > 0) {
    return {
      platform: "facebook",
      sourceUrl,
      title,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "facebook-video-0",
          kind: "video",
          thumbnailUrl: ogImage,
          formats,
        },
      ],
    };
  }

  if (ogImage && !ogImage.includes("static.xx.fbcdn.net")) {
    const ext = getUrlExtension(ogImage) || "jpg";
    return {
      platform: "facebook",
      sourceUrl,
      title,
      thumbnailUrl: ogImage,
      sourceEngine: "platform",
      items: [
        {
          id: "facebook-image-0",
          kind: "image",
          thumbnailUrl: ogImage,
          formats: [
            {
              id: "facebook-image-orig",
              label: `Original · ${ext.toUpperCase()}`,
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
      warning: "Only a preview image was publicly exposed. Private or group videos require login.",
    };
  }

  throw new Error(
    "Facebook did not expose downloadable media for this link. Make sure it is a public post or configure COBALT_API_URL in Vercel.",
  );
}
