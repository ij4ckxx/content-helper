"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CropSettings, GridOutputOrder, MaskSettings, OutputFormat, ResizeSettings, SplitSettings } from "@/types/image";

type WorkspaceStore = {
  split: SplitSettings; resize: ResizeSettings; crop: CropSettings; mask: MaskSettings; baseName: string; startNumber: number; format: OutputFormat; quality: number; separator: string; numberPadding: number; reverse: boolean; gridOrder: GridOutputOrder;
  history: WorkspaceSnapshot[]; future: WorkspaceSnapshot[];
  setSplit: (patch: Partial<SplitSettings>) => void; setResize: (patch: Partial<ResizeSettings>) => void; setCrop: (patch: Partial<CropSettings>) => void; setMask: (patch: Partial<MaskSettings>) => void;
  setOutput: (patch: Partial<Pick<WorkspaceStore, "baseName" | "startNumber" | "format" | "quality" | "separator" | "numberPadding" | "reverse" | "gridOrder">>) => void;
  undo: () => void; redo: () => void; reset: () => void;
};
type WorkspaceSnapshot = Pick<WorkspaceStore, "split" | "resize" | "crop" | "mask" | "baseName" | "startNumber" | "format" | "quality" | "separator" | "numberPadding" | "reverse" | "gridOrder">;
const defaultSplit = { mode: "vertical", count: 2, rows: 2, columns: 2, gap: 0, overlap: 0, verticalDividers: [], horizontalDividers: [] } as SplitSettings;
const defaultCrop: CropSettings = { enabled: false, x: 0, y: 0, width: 1, height: 1, aspect: "free", customAspect: 1 };
const defaultMask: MaskSettings = { shape: "rectangle", cornerRadius: 48, background: "#ffffff" };
const defaultResize: ResizeSettings = { enabled: false, width: 1280, height: 720, mode: "fit", background: "#000000", order: "before-split", positionX: .5, positionY: .5, padding: 0, backgroundMode: "solid", blur: 24, darken: .2, showSafeArea: false, safeArea: "title" };
const defaults = { split: defaultSplit, resize: defaultResize, crop: defaultCrop, mask: defaultMask, baseName: "image", startNumber: 1, format: "image/png" as OutputFormat, quality: .92, separator: "", numberPadding: 0, reverse: false, gridOrder: "row-major" as GridOutputOrder };
const snapshot = (state: WorkspaceStore): WorkspaceSnapshot => ({ split: structuredClone(state.split), resize: { ...state.resize }, crop: { ...state.crop }, mask: { ...state.mask }, baseName: state.baseName, startNumber: state.startNumber, format: state.format, quality: state.quality, separator: state.separator, numberPadding: state.numberPadding, reverse: state.reverse, gridOrder: state.gridOrder });
const remember = (state: WorkspaceStore) => [...state.history.slice(-49), snapshot(state)];

export const useWorkspaceStore = create<WorkspaceStore>()(persist((set) => ({
  ...defaults,
  history: [], future: [],
  setSplit: (patch) => set((state) => ({ split: { ...state.split, ...patch }, history: remember(state), future: [] })),
  setResize: (patch) => set((state) => ({ resize: { ...state.resize, ...patch }, history: remember(state), future: [] })),
  setCrop: (patch) => set((state) => ({ crop: { ...state.crop, ...patch }, history: remember(state), future: [] })),
  setMask: (patch) => set((state) => ({ mask: { ...state.mask, ...patch }, history: remember(state), future: [] })),
  setOutput: (patch) => set((state) => ({ ...patch, history: remember(state), future: [] })),
  undo: () => set((state) => { const previous = state.history.at(-1); if (!previous) return state; return { ...previous, history: state.history.slice(0, -1), future: [snapshot(state), ...state.future].slice(0, 50) }; }),
  redo: () => set((state) => { const next = state.future[0]; if (!next) return state; return { ...next, history: [...state.history, snapshot(state)].slice(-50), future: state.future.slice(1) }; }),
  reset: () => set((state) => ({ ...defaults, history: remember(state), future: [] })),
}), { name: "frameforge-workspace", version: 4, merge: (persisted, current) => { const saved = persisted as Partial<WorkspaceStore>; return { ...current, ...saved, split: { ...defaultSplit, ...saved.split }, resize: { ...defaultResize, ...saved.resize }, crop: { ...defaultCrop, ...saved.crop }, mask: { ...defaultMask, ...saved.mask }, history: [], future: [] }; }, partialize: (state) => ({ split: state.split, resize: state.resize, crop: state.crop, mask: state.mask, baseName: state.baseName, startNumber: state.startNumber, format: state.format, quality: state.quality, separator: state.separator, numberPadding: state.numberPadding, reverse: state.reverse, gridOrder: state.gridOrder }) }));
