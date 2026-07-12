"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OutputFormat, ResizeSettings, SplitSettings } from "@/types/image";

type WorkspaceStore = {
  split: SplitSettings; resize: ResizeSettings; baseName: string; startNumber: number; format: OutputFormat; quality: number;
  setSplit: (patch: Partial<SplitSettings>) => void; setResize: (patch: Partial<ResizeSettings>) => void;
  setOutput: (patch: Partial<Pick<WorkspaceStore, "baseName" | "startNumber" | "format" | "quality">>) => void; reset: () => void;
};
const defaults = { split: { mode: "vertical", count: 2, rows: 2, columns: 2, gap: 0, overlap: 0 } as SplitSettings, resize: { enabled: false, width: 1280, height: 720, mode: "fit", background: "#000000" } as ResizeSettings, baseName: "image", startNumber: 1, format: "image/png" as OutputFormat, quality: .92 };

export const useWorkspaceStore = create<WorkspaceStore>()(persist((set) => ({
  ...defaults,
  setSplit: (patch) => set((state) => ({ split: { ...state.split, ...patch } })),
  setResize: (patch) => set((state) => ({ resize: { ...state.resize, ...patch } })),
  setOutput: (patch) => set(patch),
  reset: () => set(defaults),
}), { name: "frameforge-workspace", partialize: (state) => ({ split: state.split, resize: state.resize, baseName: state.baseName, startNumber: state.startNumber, format: state.format, quality: state.quality }) }));
