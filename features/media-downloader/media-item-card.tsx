"use client";

import { useState } from "react";
import {
  Check,
  Download,
  ExternalLink,
  FileAudio,
  FileImage,
  FileVideo,
  ImageDown,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes, sanitizeFilename } from "@/lib/media/url";
import type { MediaFormatOption, MediaItem } from "@/types/media";

export type DownloadPreferenceMode = "all" | "video" | "audio" | "image";

function MediaKindIcon({ kind, size }: { kind: MediaItem["kind"]; size: number }) {
  if (kind === "video") return <FileVideo size={size} />;
  if (kind === "audio") return <FileAudio size={size} />;
  return <FileImage size={size} />;
}

export function pickFormatForMode(
  item: MediaItem,
  mode: DownloadPreferenceMode,
): MediaFormatOption | undefined {
  if (mode === "audio") {
    return item.formats.find((format) => format.kind === "audio") ?? item.formats[0];
  }
  if (mode === "video") {
    return item.formats.find((format) => format.kind === "video") ?? item.formats[0];
  }
  if (mode === "image") {
    return item.formats.find((format) => format.kind === "image") ?? item.formats[0];
  }
  return item.formats[0];
}

export function buildDownloadProxyUrl(format: MediaFormatOption, title: string, index: number): string {
  const baseName = index > 0 ? `${title}-${index + 1}` : title;
  const filename = sanitizeFilename(baseName, format.ext);
  const params = new URLSearchParams({
    url: format.url,
    filename,
  });
  return `/api/media/download?${params.toString()}`;
}

function triggerBrowserDownload(url: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function MediaItemCard({
  item,
  index,
  total,
  title,
  mode = "all",
  selectable = false,
  selected = false,
  onToggleSelect,
  onDownloadTriggered,
}: {
  item: MediaItem;
  index: number;
  total: number;
  title: string;
  mode?: DownloadPreferenceMode;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  onDownloadTriggered: (label: string, url: string) => void;
}) {
  const [manualFormatId, setManualFormatId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const preferredFormat = pickFormatForMode(item, mode);
  const selectedFormat =
    (manualFormatId ? item.formats.find((format) => format.id === manualFormatId) : undefined) ??
    preferredFormat ??
    item.formats[0];

  const effectiveKind = selectedFormat?.kind ?? item.kind;

  function handleDownload() {
    if (!selectedFormat) return;
    setDownloading(true);
    setCompleted(false);

    const downloadUrl = buildDownloadProxyUrl(selectedFormat, title, index);
    const filename = sanitizeFilename(
      index > 0 ? `${title}-${index + 1}` : title,
      selectedFormat.ext,
    );
    triggerBrowserDownload(downloadUrl, filename);
    onDownloadTriggered(filename, downloadUrl);

    window.setTimeout(() => {
      setDownloading(false);
      setCompleted(true);
    }, 800);
  }

  function handleDownloadThumbnail() {
    if (!item.thumbnailUrl) return;
    const filename = sanitizeFilename(
      index > 0 ? `${title}-${index + 1}-thumbnail` : `${title}-thumbnail`,
      "jpg",
    );
    const params = new URLSearchParams({ url: item.thumbnailUrl, filename });
    const downloadUrl = `/api/media/download?${params.toString()}`;
    triggerBrowserDownload(downloadUrl, filename);
    onDownloadTriggered(filename, downloadUrl);
  }

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border bg-panel transition ${
        selectable && selected
          ? "border-coral ring-2 ring-coral/20"
          : "border-line hover:border-coral/35"
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt={total > 1 ? `${title} item ${index + 1}` : title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-white/40">
            <MediaKindIcon kind={effectiveKind} size={40} />
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          {selectable ? (
            <button
              type="button"
              onClick={() => onToggleSelect?.(item.id)}
              aria-label={selected ? `Deselect item ${index + 1}` : `Select item ${index + 1}`}
              aria-pressed={selected}
              className={`grid size-6 place-items-center rounded-md border transition ${
                selected
                  ? "border-coral bg-coral text-white"
                  : "border-white/50 bg-black/60 text-transparent hover:border-white"
              }`}
            >
              <Check size={14} />
            </button>
          ) : null}
          <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
            <MediaKindIcon kind={effectiveKind} size={12} />
            {effectiveKind}
          </span>
          {total > 1 ? (
            <span className="rounded-full bg-black/70 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              #{index + 1}
            </span>
          ) : null}
        </div>

        {selectedFormat?.isHighest ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-coral px-2.5 py-1 text-[11px] font-semibold text-white shadow">
            <Sparkles size={11} />
            Best quality
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="grid gap-1.5">
          <label htmlFor={`quality-${item.id}`} className="text-xs font-semibold text-muted">
            Quality &amp; format
          </label>
          <select
            id={`quality-${item.id}`}
            value={selectedFormat?.id ?? ""}
            onChange={(event) => {
              setManualFormatId(event.target.value);
              setCompleted(false);
            }}
            className="h-11 w-full rounded-xl border border-line bg-input px-3 text-sm font-medium text-foreground focus:border-coral focus:outline-none"
          >
            {item.formats.map((format) => {
              const size = formatBytes(format.fileSizeBytes);
              return (
                <option key={format.id} value={format.id}>
                  {format.label}
                  {size ? ` (${size})` : ""}
                </option>
              );
            })}
          </select>
        </div>

        <div className="mt-auto flex items-center gap-2">
          <Button
            type="button"
            variant="primary"
            className="flex-1"
            onClick={handleDownload}
            disabled={!selectedFormat || downloading}
          >
            {downloading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Preparing...
              </>
            ) : completed ? (
              <>
                <Check size={16} />
                Download started
              </>
            ) : (
              <>
                <Download size={16} />
                Download {selectedFormat ? selectedFormat.ext.toUpperCase() : ""}
              </>
            )}
          </Button>
          {item.thumbnailUrl && item.kind !== "image" ? (
            <button
              type="button"
              onClick={handleDownloadThumbnail}
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-panel text-muted transition hover:bg-panel-hover hover:text-foreground"
              aria-label="Download thumbnail image"
              title="Download thumbnail image"
            >
              <ImageDown size={16} />
            </button>
          ) : null}
          {selectedFormat ? (
            <a
              href={selectedFormat.url}
              target="_blank"
              rel="noopener noreferrer"
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-panel text-muted transition hover:bg-panel-hover hover:text-foreground"
              aria-label="Open original media link"
              title="Open original media link"
            >
              <ExternalLink size={16} />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
