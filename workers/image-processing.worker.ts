/// <reference lib="webworker" />

import { calculateSlices } from "@/lib/canvas/calculate-slices";
import { calculateCropRect } from "@/lib/canvas/crop-image";
import { calculateMaskGeometry, clipOutputMask } from "@/lib/canvas/image-masks";
import { orderSliceRects } from "@/lib/image/output-order";
import type { ResizeSettings } from "@/types/image";
import type { WorkerProcessRequest, WorkerProcessResponse } from "@/workers/worker-types";

function drawResizedSource(source: ImageBitmap | OffscreenCanvas, sourceWidth: number, sourceHeight: number, settings: ResizeSettings) {
  const canvas = new OffscreenCanvas(settings.width, settings.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Offscreen canvas is unavailable.");
  if (settings.backgroundMode === "solid") { context.fillStyle = settings.background; context.fillRect(0, 0, canvas.width, canvas.height); }
  if (settings.backgroundMode === "blurred") { const cover = Math.max(canvas.width / sourceWidth, canvas.height / sourceHeight); const backgroundWidth = sourceWidth * cover; const backgroundHeight = sourceHeight * cover; context.save(); context.filter = `blur(${settings.blur}px)`; context.drawImage(source, 0, 0, sourceWidth, sourceHeight, (canvas.width - backgroundWidth) / 2, (canvas.height - backgroundHeight) / 2, backgroundWidth, backgroundHeight); context.restore(); if (settings.darken > 0) { context.fillStyle = `rgba(0,0,0,${settings.darken})`; context.fillRect(0, 0, canvas.width, canvas.height); } }
  const padding = Math.min(settings.padding, Math.floor((Math.min(canvas.width, canvas.height) - 1) / 2)); const targetWidth = canvas.width - padding * 2; const targetHeight = canvas.height - padding * 2;
  if (settings.mode === "stretch") { context.drawImage(source, 0, 0, sourceWidth, sourceHeight, padding, padding, targetWidth, targetHeight); return canvas; }
  const scale = settings.mode === "fit" ? Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight) : Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const width = sourceWidth * scale; const height = sourceHeight * scale;
  const x = padding + (targetWidth - width) * settings.positionX; const y = padding + (targetHeight - height) * settings.positionY;
  context.save(); context.beginPath(); context.rect(padding, padding, targetWidth, targetHeight); context.clip(); context.drawImage(source, 0, 0, sourceWidth, sourceHeight, x, y, width, height); context.restore();
  return canvas;
}

self.onmessage = async (event: MessageEvent<WorkerProcessRequest>) => {
  const request = event.data;
  try {
    const bitmap = await createImageBitmap(request.file, { imageOrientation: "from-image" });
    const cropRect = calculateCropRect(bitmap.width, bitmap.height, request.crop);
    let source: ImageBitmap | OffscreenCanvas = bitmap; let width = bitmap.width; let height = bitmap.height;
    if (request.crop.enabled) { const cropped = new OffscreenCanvas(cropRect.width, cropRect.height); const cropContext = cropped.getContext("2d"); if (!cropContext) throw new Error("Offscreen canvas is unavailable."); cropContext.drawImage(bitmap, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, cropRect.width, cropRect.height); source = cropped; width = cropped.width; height = cropped.height; }
    if (request.resize.enabled && request.resize.order === "before-split") { source = drawResizedSource(source, width, height, request.resize); width = request.resize.width; height = request.resize.height; }
    const outputs = [];
    for (const rect of orderSliceRects(calculateSlices(width, height, request.split), request.split, request.outputOrder)) {
      let sliceSource: ImageBitmap | OffscreenCanvas = source; let sliceX = rect.x; let sliceY = rect.y; let sliceWidth = rect.width; let sliceHeight = rect.height;
      if (request.resize.enabled && request.resize.order === "after-split") { const slice = new OffscreenCanvas(rect.width, rect.height); const sliceContext = slice.getContext("2d"); if (!sliceContext) throw new Error("Offscreen canvas is unavailable."); sliceContext.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height); sliceSource = drawResizedSource(slice, rect.width, rect.height, request.resize); sliceX = 0; sliceY = 0; sliceWidth = request.resize.width; sliceHeight = request.resize.height; }
      const geometry = calculateMaskGeometry(sliceWidth, sliceHeight, request.mask.shape);
      const canvas = new OffscreenCanvas(geometry.width, geometry.height); const context = canvas.getContext("2d");
      if (!context) throw new Error("Offscreen canvas is unavailable.");
      if (request.format === "image/jpeg" && (request.mask.shape === "circle" || request.mask.shape === "rounded")) { context.fillStyle = request.mask.background; context.fillRect(0, 0, canvas.width, canvas.height); }
      context.save(); clipOutputMask(context, request.mask.shape, canvas.width, canvas.height, request.mask.cornerRadius);
      context.drawImage(sliceSource, sliceX + geometry.sourceX, sliceY + geometry.sourceY, geometry.sourceWidth, geometry.sourceHeight, 0, 0, canvas.width, canvas.height); context.restore();
      outputs.push({ blob: await canvas.convertToBlob({ type: request.format, quality: request.quality }), width: canvas.width, height: canvas.height });
    }
    bitmap.close();
    const response: WorkerProcessResponse = { id: request.id, status: "completed", outputs }; self.postMessage(response);
  } catch (reason) {
    const response: WorkerProcessResponse = { id: request.id, status: "error", message: reason instanceof Error ? reason.message : "Worker processing failed." }; self.postMessage(response);
  }
};

export {};
