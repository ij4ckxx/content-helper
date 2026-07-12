"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OutputFormat, ResizeSettings, SplitSettings } from "@/types/image";

type WorkspaceStore = {
  split: SplitSettings; resize: ResizeSettings; baseName: string; startNumber: number; format: OutputFormat; quality: number;
  history: WorkspaceSnapshot[]; future: WorkspaceSnapshot[];
  setSplit: (patch: Partial<SplitSettings>) => void; setResize: (patch: Partial<ResizeSettings>) => void;
  setOutput: (patch: Partial<Pick<WorkspaceStore, "baseName" | "startNumber" | "format" | "quality">>) => void;
  undo: () => void; redo: () => void; reset: () => void;
};
type WorkspaceSnapshot = Pick<WorkspaceStore, "split" | "resize" | "baseName" | "startNumber" | "format" | "quality">;
const defaultSplit = { mode: "vertical", count: 2, rows: 2, columns: 2, gap: 0, overlap: 0, verticalDividers: [], horizontalDividers: [] } as SplitSettings;
const defaults = { split: defaultSplit, resize: { enabled: false, width: 1280, height: 720, mode: "fit", background: "#000000" } as ResizeSettings, baseName: "image", startNumber: 1, format: "image/png" as OutputFormat, quality: .92 };
const snapshot = (state: WorkspaceStore): WorkspaceSnapshot => ({ split: structuredClone(state.split), resize: { ...state.resize }, baseName: state.baseName, startNumber: state.startNumber, format: state.format, quality: state.quality });
const remember = (state: WorkspaceStore) => [...state.history.slice(-49), snapshot(state)];

export const useWorkspaceStore = create<WorkspaceStore>()(persist((set) => ({
  ...defaults,
  history: [], future: [],
  setSplit: (patch) => set((state) => ({ split: { ...state.split, ...patch }, history: remember(state), future: [] })),
  setResize: (patch) => set((state) => ({ resize: { ...state.resize, ...patch }, history: remember(state), future: [] })),
  setOutput: (patch) => set((state) => ({ ...patch, history: remember(state), future: [] })),
  undo: () => set((state) => { const previous = state.history.at(-1); if (!previous) return state; return { ...previous, history: state.history.slice(0, -1), future: [snapshot(state), ...state.future].slice(0, 50) }; }),
  redo: () => set((state) => { const next = state.future[0]; if (!next) return state; return { ...next, history: [...state.history, snapshot(state)].slice(-50), future: state.future.slice(1) }; }),
  reset: () => set((state) => ({ ...defaults, history: remember(state), future: [] })),
}), { name: "frameforge-workspace", version: 2, merge: (persisted, current) => { const saved = persisted as Partial<WorkspaceStore>; return { ...current, ...saved, split: { ...defaultSplit, ...saved.split }, history: [], future: [] }; }, partialize: (state) => ({ split: state.split, resize: state.resize, baseName: state.baseName, startNumber: state.startNumber, format: state.format, quality: state.quality }) }));
