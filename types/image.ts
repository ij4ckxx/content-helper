export type SplitMode = "vertical" | "horizontal" | "grid";
export type OutputFormat = "image/png" | "image/jpeg" | "image/webp";
export type ResizeMode = "fit" | "fill" | "stretch";
export type ResizeOrder = "before-split" | "after-split";
export type ResizeBackgroundMode = "transparent" | "solid" | "blurred";
export type GridOutputOrder = "row-major" | "column-major" | "row-reverse" | "bottom-up";
export type SafeAreaGuide = "thumbnail" | "shorts" | "banner" | "title" | "center";
export type CropAspect = "free" | "original" | "16:9" | "9:16" | "1:1" | "custom";
export type OutputShape = "rectangle" | "square" | "circle" | "rounded";

export type SplitSettings = {
  mode: SplitMode;
  count: number;
  rows: number;
  columns: number;
  gap: number;
  overlap: number;
  verticalDividers: number[];
  horizontalDividers: number[];
};

export type ResizeSettings = {
  enabled: boolean;
  width: number;
  height: number;
  mode: ResizeMode;
  background: string;
  order: ResizeOrder;
  positionX: number;
  positionY: number;
  padding: number;
  backgroundMode: ResizeBackgroundMode;
  blur: number;
  darken: number;
  showSafeArea: boolean;
  safeArea: SafeAreaGuide;
};

export type FilenameSettings = { separator: string; numberPadding: number };
export type OutputOrderSettings = { reverse: boolean; gridOrder: GridOutputOrder };

export type CropSettings = {
  enabled: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  aspect: CropAspect;
  customAspect: number;
};

export type MaskSettings = {
  shape: OutputShape;
  cornerRadius: number;
  background: string;
};

export type SliceRect = { x: number; y: number; width: number; height: number; row: number; column: number };

export type ProcessedImage = {
  id: string;
  blob: Blob;
  url: string;
  filename: string;
  width: number;
  height: number;
  selected: boolean;
};
