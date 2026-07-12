import { makeFilename, processImage } from "@/lib/image/processing";
import { uid } from "@/lib/utils";
import type { CropSettings, FilenameSettings, MaskSettings, OutputFormat, OutputOrderSettings, ProcessedImage, ResizeSettings, SplitSettings } from "@/types/image";
import type { WorkerProcessRequest, WorkerProcessResponse } from "@/workers/worker-types";

type ProcessOptions = { file: File; split: SplitSettings; resize: ResizeSettings; crop?: CropSettings; mask?: MaskSettings; filename?: FilenameSettings; outputOrder?: OutputOrderSettings; baseName: string; startNumber: number; format: OutputFormat; quality: number };

export async function processImageWithWorker(options: ProcessOptions, signal?: AbortSignal): Promise<ProcessedImage[]> {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return processImage(options);
  const requestId = uid("job");
  const worker = new Worker(new URL("./image-processing.worker.ts", import.meta.url), { type: "module" });
  return new Promise((resolve, reject) => {
    const cancel = () => { worker.terminate(); reject(new DOMException("Image processing was cancelled.", "AbortError")); };
    signal?.addEventListener("abort", cancel, { once: true });
    worker.onerror = () => { worker.terminate(); signal?.removeEventListener("abort", cancel); void processImage(options).then(resolve, reject); };
    worker.onmessage = (event: MessageEvent<WorkerProcessResponse>) => {
      if (event.data.id !== requestId) return; worker.terminate(); signal?.removeEventListener("abort", cancel);
      if (event.data.status === "error") { void processImage(options).then(resolve, reject); return; }
      resolve(event.data.outputs.map((output, index) => ({ id: uid("output"), blob: output.blob, url: URL.createObjectURL(output.blob), filename: makeFilename(options.baseName, options.startNumber + index, options.format, options.filename), width: output.width, height: output.height, selected: true })));
    };
    const request: WorkerProcessRequest = { id: requestId, file: options.file, split: options.split, resize: options.resize, crop: options.crop ?? { enabled: false, x: 0, y: 0, width: 1, height: 1, aspect: "free", customAspect: 1 }, mask: options.mask ?? { shape: "rectangle", cornerRadius: 0, background: "#ffffff" }, outputOrder: options.outputOrder ?? { reverse: false, gridOrder: "row-major" }, format: options.format, quality: options.quality };
    worker.postMessage(request);
  });
}
