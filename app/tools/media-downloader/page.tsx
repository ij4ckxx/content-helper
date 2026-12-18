import type { Metadata } from "next";
import { MediaDownloaderWorkspace } from "@/features/media-downloader/media-downloader-workspace";

export const metadata: Metadata = {
  title: "Media downloader",
  description: "Download public videos and images in high quality from X/Twitter, Pinterest, YouTube, Instagram, Facebook, Telegram, and direct links.",
};

export default function MediaDownloaderPage() {
  return <MediaDownloaderWorkspace />;
}
