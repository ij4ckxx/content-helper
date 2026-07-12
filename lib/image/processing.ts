import { calculateSlices } from "@/lib/canvas/calculate-slices";
import { calculateCropRect } from "@/lib/canvas/crop-image";
import { calculateMaskGeometry, clipOutputMask } from "@/lib/canvas/image-masks";
import type { CropSettings, MaskSettings, OutputFormat, ProcessedImage, ResizeSettings, SplitSettings } from "@/types/image";
import { uid } from "@/lib/utils";

export function sanitizeFilename(value: string) {
  return value.trim().replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-").replace(/\s+/g, "-").replace(/-+/g, "-") || "image";
}

export function makeFilename(baseName: string, index: number, format: OutputFormat) {
  const extension = format === "image/jpeg" ? "jpg" : format.split("/")[1];
  return `${sanitizeFilename(baseName)}${index}.${extension}`;
}

function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat, quality: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Canvas export failed.")), format, quality));
}

function drawResized(source: CanvasImageSource, sourceWidth: number, sourceHeight: number, settings: ResizeSettings) {
  const canvas = document.createElement("canvas");
  canvas.width = settings.width;
  canvas.height = settings.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable in this browser.");
  context.fillStyle = settings.background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (settings.mode === "stretch") {
    context.drawImage(source, 0, 0, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  const scale = settings.mode === "fit"
    ? Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight)
    : Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  context.drawImage(source, 0, 0, sourceWidth, sourceHeight, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  return canvas;
}

export async function processImage(options: {
  file: File;
  split: SplitSettings;
  resize: ResizeSettings;
  baseName: string;
  startNumber: number;
  format: OutputFormat;
  quality: number;
  crop?: CropSettings;
  mask?: MaskSettings;
}) {
  const bitmap = await createImageBitmap(options.file, { imageOrientation: "from-image" });
  try {
    const crop = options.crop ?? { enabled: false, x: 0, y: 0, width: 1, height: 1, aspect: "free", customAspect: 1 };
    const mask = options.mask ?? { shape: "rectangle", cornerRadius: 0, background: "#ffffff" };
    const cropRect = calculateCropRect(bitmap.width, bitmap.height, crop);
    let source: CanvasImageSource = bitmap; let sourceWidth = bitmap.width; let sourceHeight = bitmap.height;
    if (crop.enabled) {
      const cropped = document.createElement("canvas"); cropped.width = cropRect.width; cropped.height = cropRect.height;
      const cropContext = cropped.getContext("2d"); if (!cropContext) throw new Error("Canvas is unavailable in this browser.");
      cropContext.drawImage(bitmap, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, cropRect.width, cropRect.height);
      source = cropped; sourceWidth = cropped.width; sourceHeight = cropped.height;
    }
    if (options.resize.enabled) { source = drawResized(source, sourceWidth, sourceHeight, options.resize); sourceWidth = options.resize.width; sourceHeight = options.resize.height; }
    const width = sourceWidth; const height = sourceHeight;
    const rects = calculateSlices(width, height, options.split);
    const outputs: ProcessedImage[] = [];
    for (let index = 0; index < rects.length; index += 1) {
      const rect = rects[index];
      const geometry = calculateMaskGeometry(rect.width, rect.height, mask.shape);
      const canvas = document.createElement("canvas");
      canvas.width = geometry.width;
      canvas.height = geometry.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable in this browser.");
      if (options.format === "image/jpeg" && (mask.shape === "circle" || mask.shape === "rounded")) { context.fillStyle = mask.background; context.fillRect(0, 0, canvas.width, canvas.height); }
      context.save(); clipOutputMask(context, mask.shape, canvas.width, canvas.height, mask.cornerRadius);
      context.drawImage(source, rect.x + geometry.sourceX, rect.y + geometry.sourceY, geometry.sourceWidth, geometry.sourceHeight, 0, 0, canvas.width, canvas.height); context.restore();
      const blob = await canvasToBlob(canvas, options.format, options.quality);
      outputs.push({ id: uid("output"), blob, url: URL.createObjectURL(blob), filename: makeFilename(options.baseName, options.startNumber + index, options.format), width: canvas.width, height: canvas.height, selected: true });
    }
    return outputs;
  } finally {
    bitmap.close();
  }
}
