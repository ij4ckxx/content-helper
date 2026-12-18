import { z } from "zod";

export const mediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Paste a public video or image link.")
  .max(2048, "That link is too long.")
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http:// or https:// URL.");

export const mediaInfoRequestSchema = z.object({
  url: mediaUrlSchema,
});

export const mediaDownloadQuerySchema = z.object({
  url: mediaUrlSchema,
  filename: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .optional(),
});
