import type { Metadata } from "next";
import { ImageSplitterWorkspace } from "@/features/image-splitter/image-splitter-workspace";
export const metadata: Metadata = { title: "Image splitter", description: "Split images into exact vertical, horizontal, or grid pieces in your browser." };
export default function ImageSplitterPage() { return <ImageSplitterWorkspace />; }
