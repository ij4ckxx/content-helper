import { calculateSlices } from "@/lib/canvas/calculate-slices";
import type { OutputFormat, ProcessedImage, ResizeSettings, SplitSettings } from "@/types/image";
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
}) {
  const bitmap = await createImageBitmap(options.file, { imageOrientation: "from-image" });
  try {
    const source = options.resize.enabled ? drawResized(bitmap, bitmap.width, bitmap.height, options.resize) : bitmap;
    const width = options.resize.enabled ? options.resize.width : bitmap.width;
    const height = options.resize.enabled ? options.resize.height : bitmap.height;
    const rects = calculateSlices(width, height, options.split);
    const outputs: ProcessedImage[] = [];
    for (let index = 0; index < rects.length; index += 1) {
      const rect = rects[index];
      const canvas = document.createElement("canvas");
      canvas.width = rect.width;
      canvas.height = rect.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable in this browser.");
      context.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height);
      const blob = await canvasToBlob(canvas, options.format, options.quality);
      outputs.push({ id: uid("output"), blob, url: URL.createObjectURL(blob), filename: makeFilename(options.baseName, options.startNumber + index, options.format), width: rect.width, height: rect.height, selected: true });
    }
    return outputs;
  } finally {
    bitmap.close();
  }
}
