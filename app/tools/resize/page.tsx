import type { Metadata } from "next";
import { ResizeWorkspace } from "@/features/resize/resize-workspace";
export const metadata: Metadata = { title: "Resize & presets" };
export default function ResizePage(){return <ResizeWorkspace/>;}
