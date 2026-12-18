import { afterEach, describe, expect, it, vi } from "vitest";
import { extractDirectMedia } from "@/lib/media/extractors/direct";
import { extractInstagramMedia } from "@/lib/media/extractors/instagram";
import { extractPinterestMedia } from "@/lib/media/extractors/pinterest";
import { extractTelegramMedia } from "@/lib/media/extractors/telegram";
import { extractTwitterMedia } from "@/lib/media/extractors/twitter";

describe("media extractors", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts direct media metadata", async () => {
    const result = await extractDirectMedia("https://cdn.example.com/demo/sample.mp4");
    expect(result.platform).toBe("direct");
    expect(result.items[0].kind).toBe("video");
    expect(result.items[0].formats[0].isHighest).toBe(true);
    expect(result.items[0].formats[0].ext).toBe("mp4");
  });

  it("extracts X/Twitter video qualities sorted highest first", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            tweet: {
              text: "Launch clip",
              author: { screen_name: "nasa" },
              media: {
                all: [
                  {
                    type: "video",
                    duration: 12,
                    thumbnail_url: "https://pbs.twimg.com/thumb.jpg",
                    variants: [
                      { url: "https://video.twimg.com/320x180/low.mp4", bitrate: 256000, content_type: "video/mp4" },
                      { url: "https://video.twimg.com/1280x720/hd.mp4", bitrate: 2176000, content_type: "video/mp4" },
                    ],
                  },
                ],
              },
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const result = await extractTwitterMedia("https://x.com/nasa/status/123456");
    expect(result.platform).toBe("twitter");
    expect(result.author).toBe("@nasa");
    expect(result.items[0].formats[0].url).toContain("hd.mp4");
    expect(result.items[0].formats[0].isHighest).toBe(true);
    expect(result.items[0].formats).toHaveLength(2);
  });

  it("upgrades Pinterest image URLs to originals", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          `<html><head>
            <meta property="og:title" content="Minimal desk" />
            <meta property="og:image" content="https://i.pinimg.com/736x/ab/cd/ef/sample.jpg" />
          </head></html>`,
          { status: 200, headers: { "content-type": "text/html" } },
        ),
      ),
    );

    const result = await extractPinterestMedia("https://www.pinterest.com/pin/12345/");
    expect(result.items[0].formats[0].url).toBe("https://i.pinimg.com/originals/ab/cd/ef/sample.jpg");
    expect(result.items[0].formats[0].isHighest).toBe(true);
  });

  it("extracts Instagram video_versions with metadata", async () => {
    const efg = Buffer.from(
      JSON.stringify({ vencode_tag: "xpv_progressive.INSTAGRAM.CLIPS.C3.960.dash_baseline_1_v1", duration_s: 22 }),
    ).toString("base64");
    const mockHtml = `<html><head>
      <meta property="og:title" content="Creator on Instagram: &quot;Demo reel&quot;" />
      <meta property="og:url" content="https://www.instagram.com/demo_creator/reel/Dd_UntCtS_4/" />
      <meta property="og:image" content="https://scontent.cdninstagram.com/cover.jpg" />
    </head><script>{"video_versions":[{"type":101,"url":"https:\\/\\/instagram.example.com\\/reel.mp4?efg=${encodeURIComponent(efg)}"}]}</script></html>`;

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(mockHtml, { status: 200, headers: { "content-type": "text/html" } })),
    );

    const result = await extractInstagramMedia("https://www.instagram.com/p/Dd_UntCtS_4/");
    expect(result.platform).toBe("instagram");
    expect(result.author).toBe("@demo_creator");
    expect(result.durationSeconds).toBe(22);
    expect(result.items[0].kind).toBe("video");
    expect(result.items[0].formats[0].isHighest).toBe(true);
    expect(result.items[0].formats[0].label).toContain("960p");
  });

  it("extracts public Telegram channel video embeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          `<div class="tgme_widget_message_text">Demo post</div>
           <video src="https://cdn4.telegram-cdn.org/file/sample.mp4"></video>`,
          { status: 200, headers: { "content-type": "text/html" } },
        ),
      ),
    );

    const result = await extractTelegramMedia("https://t.me/examplechannel/99");
    expect(result.platform).toBe("telegram");
    expect(result.items[0].kind).toBe("video");
    expect(result.items[0].formats[0].url).toBe("https://cdn4.telegram-cdn.org/file/sample.mp4");
  });
});
