import type { CropSettings, MaskSettings, OutputFormat, ResizeSettings, SplitSettings } from "@/types/image";

export type WorkerProcessRequest = {
  id: string;
  file: File;
  split: SplitSettings;
  resize: ResizeSettings;
  crop: CropSettings;
  mask: MaskSettings;
  format: OutputFormat;
  quality: number;
};

export type WorkerOutput = { blob: Blob; width: number; height: number };
export type WorkerProcessResponse =
  | { id: string; status: "completed"; outputs: WorkerOutput[] }
  | { id: string; status: "error"; message: string };
