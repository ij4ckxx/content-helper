/// <reference lib="webworker" />

import { calculateSlices } from "@/lib/canvas/calculate-slices";
import { calculateCropRect } from "@/lib/canvas/crop-image";
import { calculateMaskGeometry, clipOutputMask } from "@/lib/canvas/image-masks";
import type { ResizeSettings } from "@/types/image";
import type { WorkerProcessRequest, WorkerProcessResponse } from "@/workers/worker-types";

function drawResizedSource(source: ImageBitmap | OffscreenCanvas, sourceWidth: number, sourceHeight: number, settings: ResizeSettings) {
  const canvas = new OffscreenCanvas(settings.width, settings.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Offscreen canvas is unavailable.");
  context.fillStyle = settings.background; context.fillRect(0, 0, canvas.width, canvas.height);
  if (settings.mode === "stretch") { context.drawImage(source, 0, 0, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height); return canvas; }
  const scale = settings.mode === "fit" ? Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight) : Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight);
  const width = sourceWidth * scale; const height = sourceHeight * scale;
  context.drawImage(source, 0, 0, sourceWidth, sourceHeight, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  return canvas;
}

self.onmessage = async (event: MessageEvent<WorkerProcessRequest>) => {
  const request = event.data;
  try {
    const bitmap = await createImageBitmap(request.file, { imageOrientation: "from-image" });
    const cropRect = calculateCropRect(bitmap.width, bitmap.height, request.crop);
    let source: ImageBitmap | OffscreenCanvas = bitmap; let width = bitmap.width; let height = bitmap.height;
    if (request.crop.enabled) { const cropped = new OffscreenCanvas(cropRect.width, cropRect.height); const cropContext = cropped.getContext("2d"); if (!cropContext) throw new Error("Offscreen canvas is unavailable."); cropContext.drawImage(bitmap, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, cropRect.width, cropRect.height); source = cropped; width = cropped.width; height = cropped.height; }
    if (request.resize.enabled) { source = drawResizedSource(source, width, height, request.resize); width = request.resize.width; height = request.resize.height; }
    const outputs = [];
    for (const rect of calculateSlices(width, height, request.split)) {
      const geometry = calculateMaskGeometry(rect.width, rect.height, request.mask.shape);
      const canvas = new OffscreenCanvas(geometry.width, geometry.height); const context = canvas.getContext("2d");
      if (!context) throw new Error("Offscreen canvas is unavailable.");
      if (request.format === "image/jpeg" && (request.mask.shape === "circle" || request.mask.shape === "rounded")) { context.fillStyle = request.mask.background; context.fillRect(0, 0, canvas.width, canvas.height); }
      context.save(); clipOutputMask(context, request.mask.shape, canvas.width, canvas.height, request.mask.cornerRadius);
      context.drawImage(source, rect.x + geometry.sourceX, rect.y + geometry.sourceY, geometry.sourceWidth, geometry.sourceHeight, 0, 0, canvas.width, canvas.height); context.restore();
      outputs.push({ blob: await canvas.convertToBlob({ type: request.format, quality: request.quality }), width: canvas.width, height: canvas.height });
    }
    bitmap.close();
    const response: WorkerProcessResponse = { id: request.id, status: "completed", outputs }; self.postMessage(response);
  } catch (reason) {
    const response: WorkerProcessResponse = { id: request.id, status: "error", message: reason instanceof Error ? reason.message : "Worker processing failed." }; self.postMessage(response);
  }
};

export {};
