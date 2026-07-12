import { calculateSlices } from "@/lib/canvas/calculate-slices";
import { calculateCropRect } from "@/lib/canvas/crop-image";
import { calculateMaskGeometry, clipOutputMask } from "@/lib/canvas/image-masks";
import { orderSliceRects } from "@/lib/image/output-order";
import type { CropSettings, FilenameSettings, MaskSettings, OutputFormat, OutputOrderSettings, ProcessedImage, ResizeSettings, SplitSettings } from "@/types/image";
import { uid } from "@/lib/utils";

export function sanitizeFilename(value: string) {
  return value.trim().replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-").replace(/\s+/g, "-").replace(/-+/g, "-") || "image";
}

export function makeFilename(baseName: string, index: number, format: OutputFormat, settings: FilenameSettings = { separator: "", numberPadding: 0 }) {
  const extension = format === "image/jpeg" ? "jpg" : format.split("/")[1];
  const separator = settings.separator.replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-");
  return `${sanitizeFilename(baseName)}${separator}${String(index).padStart(settings.numberPadding, "0")}.${extension}`;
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
  if (settings.backgroundMode === "solid") { context.fillStyle = settings.background; context.fillRect(0, 0, canvas.width, canvas.height); }
  if (settings.backgroundMode === "blurred") {
    const cover = Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight); const backgroundWidth = sourceWidth * cover; const backgroundHeight = sourceHeight * cover;
    context.save(); context.filter = `blur(${settings.blur}px)`; context.drawImage(source, 0, 0, sourceWidth, sourceHeight, (canvas.width - backgroundWidth) / 2, (canvas.height - backgroundHeight) / 2, backgroundWidth, backgroundHeight); context.restore();
    if (settings.darken > 0) { context.fillStyle = `rgba(0,0,0,${settings.darken})`; context.fillRect(0, 0, canvas.width, canvas.height); }
  }
  const padding = Math.min(settings.padding, Math.floor((Math.min(canvas.width, canvas.height) - 1) / 2));
  const targetWidth = canvas.width - padding * 2; const targetHeight = canvas.height - padding * 2;
  if (settings.mode === "stretch") {
    context.drawImage(source, 0, 0, sourceWidth, sourceHeight, padding, padding, targetWidth, targetHeight);
    return canvas;
  }
  const scale = settings.mode === "fit"
    ? Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight)
    : Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  const x = padding + (targetWidth - width) * settings.positionX; const y = padding + (targetHeight - height) * settings.positionY;
  context.save(); context.beginPath(); context.rect(padding, padding, targetWidth, targetHeight); context.clip(); context.drawImage(source, 0, 0, sourceWidth, sourceHeight, x, y, width, height); context.restore();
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
  filename?: FilenameSettings;
  outputOrder?: OutputOrderSettings;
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
    const resizeBefore = options.resize.enabled && options.resize.order === "before-split";
    if (resizeBefore) { source = drawResized(source, sourceWidth, sourceHeight, options.resize); sourceWidth = options.resize.width; sourceHeight = options.resize.height; }
    const width = sourceWidth; const height = sourceHeight;
    const rects = orderSliceRects(calculateSlices(width, height, options.split), options.split, options.outputOrder ?? { reverse: false, gridOrder: "row-major" });
    const outputs: ProcessedImage[] = [];
    for (let index = 0; index < rects.length; index += 1) {
      const rect = rects[index];
      let sliceSource = source; let sliceX = rect.x; let sliceY = rect.y; let sliceWidth = rect.width; let sliceHeight = rect.height;
      if (options.resize.enabled && options.resize.order === "after-split") {
        const slice = document.createElement("canvas"); slice.width = rect.width; slice.height = rect.height; const sliceContext = slice.getContext("2d"); if (!sliceContext) throw new Error("Canvas is unavailable in this browser.");
        sliceContext.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height); sliceSource = drawResized(slice, rect.width, rect.height, options.resize); sliceX = 0; sliceY = 0; sliceWidth = options.resize.width; sliceHeight = options.resize.height;
      }
      const geometry = calculateMaskGeometry(sliceWidth, sliceHeight, mask.shape);
      const canvas = document.createElement("canvas");
      canvas.width = geometry.width;
      canvas.height = geometry.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable in this browser.");
      if (options.format === "image/jpeg" && (mask.shape === "circle" || mask.shape === "rounded")) { context.fillStyle = mask.background; context.fillRect(0, 0, canvas.width, canvas.height); }
      context.save(); clipOutputMask(context, mask.shape, canvas.width, canvas.height, mask.cornerRadius);
      context.drawImage(sliceSource, sliceX + geometry.sourceX, sliceY + geometry.sourceY, geometry.sourceWidth, geometry.sourceHeight, 0, 0, canvas.width, canvas.height); context.restore();
      const blob = await canvasToBlob(canvas, options.format, options.quality);
      outputs.push({ id: uid("output"), blob, url: URL.createObjectURL(blob), filename: makeFilename(options.baseName, options.startNumber + index, options.format, options.filename), width: canvas.width, height: canvas.height, selected: true });
    }
    return outputs;
  } finally {
    bitmap.close();
  }
}
