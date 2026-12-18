export type MediaPlatform =
  | "youtube"
  | "instagram"
  | "pinterest"
  | "twitter"
  | "facebook"
  | "telegram"
  | "direct";

export type MediaKind = "video" | "image" | "audio";

export type PlatformSupportLevel = "reliable" | "partial" | "limited";

export interface MediaPlatformInfo {
  id: MediaPlatform;
  label: string;
  shortLabel: string;
  support: PlatformSupportLevel;
  description: string;
  exampleUrl: string;
  accentClass: string;
}

export interface MediaFormatOption {
  id: string;
  label: string;
  quality: string;
  ext: string;
  mimeType: string;
  url: string;
  kind: MediaKind;
  width?: number;
  height?: number;
  fileSizeBytes?: number;
  hasAudio?: boolean;
  isHighest?: boolean;
}

export interface MediaItem {
  id: string;
  kind: MediaKind;
  thumbnailUrl?: string;
  formats: MediaFormatOption[];
}

export interface MediaInfoResult {
  platform: MediaPlatform;
  sourceUrl: string;
  title: string;
  author?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
  items: MediaItem[];
  sourceEngine: "direct" | "platform" | "cobalt";
  warning?: string;
}

export interface MediaInfoErrorPayload {
  error: string;
  platform?: MediaPlatform;
  suggestion?: string;
}
