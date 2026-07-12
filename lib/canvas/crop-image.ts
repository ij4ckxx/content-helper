import type { CropSettings } from "@/types/image";

export type PixelCrop = { x: number; y: number; width: number; height: number };

export function calculateCropRect(sourceWidth: number, sourceHeight: number, crop: CropSettings): PixelCrop {
  if (!crop.enabled) return { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  const x = Math.min(sourceWidth - 1, Math.max(0, Math.round(crop.x * sourceWidth)));
  const y = Math.min(sourceHeight - 1, Math.max(0, Math.round(crop.y * sourceHeight)));
  const width = Math.max(1, Math.min(sourceWidth - x, Math.round(crop.width * sourceWidth)));
  const height = Math.max(1, Math.min(sourceHeight - y, Math.round(crop.height * sourceHeight)));
  return { x, y, width, height };
}

export function cropForAspect(sourceWidth: number, sourceHeight: number, ratio: number): Pick<CropSettings, "x" | "y" | "width" | "height"> {
  const sourceRatio = sourceWidth / sourceHeight;
  if (sourceRatio > ratio) { const width = ratio / sourceRatio; return { x: (1 - width) / 2, y: 0, width, height: 1 }; }
  const height = sourceRatio / ratio; return { x: 0, y: (1 - height) / 2, width: 1, height };
}
