/// <reference lib="webworker" />

import { calculateSlices } from "@/lib/canvas/calculate-slices";
import type { ResizeSettings } from "@/types/image";
import type { WorkerProcessRequest, WorkerProcessResponse } from "@/workers/worker-types";

function drawResized(source: ImageBitmap, settings: ResizeSettings) {
  const canvas = new OffscreenCanvas(settings.width, settings.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Offscreen canvas is unavailable.");
  context.fillStyle = settings.background; context.fillRect(0, 0, canvas.width, canvas.height);
  if (settings.mode === "stretch") { context.drawImage(source, 0, 0, source.width, source.height, 0, 0, canvas.width, canvas.height); return canvas; }
  const scale = settings.mode === "fit" ? Math.min(canvas.width / source.width, canvas.height / source.height) : Math.max(canvas.width / source.width, canvas.height / source.height);
  const width = source.width * scale; const height = source.height * scale;
  context.drawImage(source, 0, 0, source.width, source.height, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  return canvas;
}

self.onmessage = async (event: MessageEvent<WorkerProcessRequest>) => {
  const request = event.data;
  try {
    const bitmap = await createImageBitmap(request.file, { imageOrientation: "from-image" });
    const source = request.resize.enabled ? drawResized(bitmap, request.resize) : bitmap;
    const width = request.resize.enabled ? request.resize.width : bitmap.width;
    const height = request.resize.enabled ? request.resize.height : bitmap.height;
    const outputs = [];
    for (const rect of calculateSlices(width, height, request.split)) {
      const canvas = new OffscreenCanvas(rect.width, rect.height); const context = canvas.getContext("2d");
      if (!context) throw new Error("Offscreen canvas is unavailable.");
      context.drawImage(source, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height);
      outputs.push({ blob: await canvas.convertToBlob({ type: request.format, quality: request.quality }), width: rect.width, height: rect.height });
    }
    bitmap.close();
    const response: WorkerProcessResponse = { id: request.id, status: "completed", outputs }; self.postMessage(response);
  } catch (reason) {
    const response: WorkerProcessResponse = { id: request.id, status: "error", message: reason instanceof Error ? reason.message : "Worker processing failed." }; self.postMessage(response);
  }
};

export {};
