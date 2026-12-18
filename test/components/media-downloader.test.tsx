import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MediaDownloaderWorkspace } from "@/features/media-downloader/media-downloader-workspace";

describe("MediaDownloaderWorkspace", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("detects platform from pasted URL and displays quality options", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            platform: "twitter",
            sourceUrl: "https://x.com/nasa/status/123",
            title: "Space clip",
            author: "@nasa",
            durationSeconds: 18,
            sourceEngine: "platform",
            items: [
              {
                id: "item-0",
                kind: "video",
                formats: [
                  {
                    id: "f-hd",
                    label: "1280x720 · MP4 (Highest)",
                    quality: "1280x720",
                    ext: "mp4",
                    mimeType: "video/mp4",
                    url: "https://video.twimg.com/hd.mp4",
                    kind: "video",
                    isHighest: true,
                  },
                  {
                    id: "f-sd",
                    label: "640x360 · MP4",
                    quality: "640x360",
                    ext: "mp4",
                    mimeType: "video/mp4",
                    url: "https://video.twimg.com/sd.mp4",
                    kind: "video",
                  },
                ],
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const user = userEvent.setup();
    render(<MediaDownloaderWorkspace />);

    const input = screen.getByLabelText("Video or image URL");
    await user.type(input, "https://x.com/nasa/status/123");
    expect(screen.getByText("Detected:")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Fetch media" }));
    expect(await screen.findByText("Space clip")).toBeVisible();

    const select = screen.getByLabelText("Quality & format");
    expect(select).toHaveValue("f-hd");
    expect(screen.getByRole("option", { name: "640x360 · MP4" })).toBeInTheDocument();
  });
});
