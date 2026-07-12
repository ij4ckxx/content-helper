export const LIMITS = {
  maxFileSize: 50 * 1024 * 1024,
  maxWidth: 20_000,
  maxHeight: 20_000,
  maxPixels: 120_000_000,
  maxSplitCount: 20,
  maxGridRows: 10,
  maxGridColumns: 10,
  maxBatchImages: 50,
  maxProjectImages: 500,
} as const;

export const RESIZE_PRESETS = [
  { id: "thumbnail", label: "YouTube thumbnail", width: 1280, height: 720 },
  { id: "video", label: "YouTube video", width: 1920, height: 1080 },
  { id: "shorts", label: "YouTube Shorts", width: 1080, height: 1920 },
  { id: "instagram-square", label: "Instagram square", width: 1080, height: 1080 },
  { id: "instagram-portrait", label: "Instagram portrait", width: 1080, height: 1350 },
  { id: "story", label: "Story / Reel", width: 1080, height: 1920 },
  { id: "x-post", label: "X post", width: 1600, height: 900 },
] as const;

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
