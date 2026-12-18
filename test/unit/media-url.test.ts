import { describe, expect, it } from "vitest";
import {
  detectMediaPlatform,
  extractTelegramPostInfo,
  extractTwitterStatusInfo,
  extractYouTubeVideoId,
  formatBytes,
  formatDuration,
  isSafeRemoteUrl,
  sanitizeFilename,
} from "@/lib/media/url";

describe("media url helpers", () => {
  it("detects supported platforms accurately", () => {
    expect(detectMediaPlatform("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("youtube");
    expect(detectMediaPlatform("https://youtu.be/dQw4w9WgXcQ")).toBe("youtube");
    expect(detectMediaPlatform("https://x.com/user/status/123456")).toBe("twitter");
    expect(detectMediaPlatform("https://twitter.com/user/status/123456")).toBe("twitter");
    expect(detectMediaPlatform("https://www.pinterest.com/pin/123456/")).toBe("pinterest");
    expect(detectMediaPlatform("https://pin.it/abc123")).toBe("pinterest");
    expect(detectMediaPlatform("https://www.instagram.com/reel/abc123/")).toBe("instagram");
    expect(detectMediaPlatform("https://www.facebook.com/watch/?v=123456")).toBe("facebook");
    expect(detectMediaPlatform("https://t.me/channelname/42")).toBe("telegram");
    expect(detectMediaPlatform("https://example.com/assets/clip.mp4")).toBe("direct");
    expect(detectMediaPlatform("https://example.com/page")).toBeNull();
  });

  it("blocks private and local URLs for SSRF safety", () => {
    expect(isSafeRemoteUrl("http://localhost:3000/secret")).toBe(false);
    expect(isSafeRemoteUrl("http://127.0.0.1/admin")).toBe(false);
    expect(isSafeRemoteUrl("http://192.168.1.5/file.mp4")).toBe(false);
    expect(isSafeRemoteUrl("http://10.0.0.1/internal")).toBe(false);
    expect(isSafeRemoteUrl("ftp://example.com/file.mp4")).toBe(false);
    expect(isSafeRemoteUrl("https://pbs.twimg.com/media/abc.jpg")).toBe(true);
  });

  it("extracts platform IDs", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/shorts/abcDEF12345")).toBe("abcDEF12345");
    expect(extractYouTubeVideoId("https://youtu.be/abcDEF12345?t=10")).toBe("abcDEF12345");
    expect(extractTwitterStatusInfo("https://x.com/nasa/status/1234567890")).toEqual({
      username: "nasa",
      statusId: "1234567890",
    });
    expect(extractTelegramPostInfo("https://t.me/durov/123")).toEqual({
      channel: "durov",
      messageId: "123",
    });
    expect(extractTelegramPostInfo("https://t.me/s/durov/123")).toEqual({
      channel: "durov",
      messageId: "123",
    });
    expect(extractTelegramPostInfo("https://t.me/c/123456/789")).toBeNull();
  });

  it("sanitizes filenames and formats bytes/duration", () => {
    expect(sanitizeFilename("My Video: 4K / Best!", "mp4")).toBe("My-Video-4K-Best.mp4");
    expect(sanitizeFilename("", "jpg")).toBe("media-download.jpg");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(10 * 1024 * 1024)).toBe("10 MB");
    expect(formatDuration(125)).toBe("2:05");
    expect(formatDuration(3661)).toBe("1:01:01");
  });
});
