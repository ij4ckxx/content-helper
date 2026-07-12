import { z } from "zod";
import { LIMITS } from "@/constants/image";

export const splitSettingsSchema = z.object({
  mode: z.enum(["vertical", "horizontal", "grid"]),
  count: z.number().int().min(2).max(LIMITS.maxSplitCount),
  rows: z.number().int().min(1).max(LIMITS.maxGridRows),
  columns: z.number().int().min(1).max(LIMITS.maxGridColumns),
  gap: z.number().int().min(0).max(200),
  overlap: z.number().int().min(0).max(200),
  verticalDividers: z.array(z.number().gt(0).lt(1)).max(LIMITS.maxGridColumns - 1),
  horizontalDividers: z.array(z.number().gt(0).lt(1)).max(LIMITS.maxGridRows - 1),
}).refine((value) => value.gap === 0 || value.overlap === 0, {
  message: "Gap and overlap cannot be used at the same time.",
}).refine((value) => value.verticalDividers.every((item, index) => index === 0 || item > value.verticalDividers[index - 1]), {
  message: "Vertical dividers must remain in order.",
}).refine((value) => value.horizontalDividers.every((item, index) => index === 0 || item > value.horizontalDividers[index - 1]), {
  message: "Horizontal dividers must remain in order.",
});

export const resizeSettingsSchema = z.object({
  enabled: z.boolean(),
  width: z.number().int().min(1).max(LIMITS.maxWidth),
  height: z.number().int().min(1).max(LIMITS.maxHeight),
  mode: z.enum(["fit", "fill", "stretch"]),
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export const outputSettingsSchema = z.object({
  baseName: z.string().trim().min(1, "Enter a filename."),
  startNumber: z.number().int().min(0).max(9999),
  format: z.enum(["image/png", "image/jpeg", "image/webp"]),
  quality: z.number().min(0.1).max(1),
});

export function validateImageFile(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Choose a PNG, JPEG, or WebP image.";
  if (file.size > LIMITS.maxFileSize) return "This image is larger than the 50 MB safety limit.";
  return null;
}
