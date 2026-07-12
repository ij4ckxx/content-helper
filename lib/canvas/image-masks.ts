import type { OutputShape } from "@/types/image";

export type MaskGeometry = { width: number; height: number; sourceX: number; sourceY: number; sourceWidth: number; sourceHeight: number };

export function calculateMaskGeometry(width: number, height: number, shape: OutputShape): MaskGeometry {
  if (shape !== "square" && shape !== "circle") return { width, height, sourceX: 0, sourceY: 0, sourceWidth: width, sourceHeight: height };
  const side = Math.min(width, height);
  return { width: side, height: side, sourceX: Math.floor((width - side) / 2), sourceY: Math.floor((height - side) / 2), sourceWidth: side, sourceHeight: side };
}

type MaskContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function clipOutputMask(context: MaskContext, shape: OutputShape, width: number, height: number, cornerRadius: number) {
  if (shape === "rectangle" || shape === "square") return;
  context.beginPath();
  if (shape === "circle") context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2);
  else context.roundRect(0, 0, width, height, Math.min(cornerRadius, width / 2, height / 2));
  context.closePath(); context.clip();
}
