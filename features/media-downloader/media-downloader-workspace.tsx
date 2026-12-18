"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ClipboardPaste,
  Clock,
  Download,
  History,
  Info,
  Link2,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MEDIA_PLATFORMS } from "@/constants/media";
import { buildDownloadProxyUrl, MediaItemCard } from "@/features/media-downloader/media-item-card";
import { PlatformBadge } from "@/features/media-downloader/platform-badge";
import { detectMediaPlatform, formatDuration, sanitizeFilename } from "@/lib/media/url";
import type { MediaInfoResult, MediaPlatform } from "@/types/media";

interface HistoryEntry {
  id: string;
  label: string;
  platform: MediaPlatform;
  sourceUrl: string;
  timestamp: string;
}

export function MediaDownloaderWorkspace() {
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MediaInfoResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const detectedPlatform = useMemo(() => {
    if (!urlInput.trim()) return null;
    return detectMediaPlatform(urlInput);
  }, [urlInput]);

  async function handleFetch(event?: FormEvent) {
    event?.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError("Paste a public video or image link first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/media/info", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const payload = (await response.json()) as MediaInfoResult & { error?: string };

      if (!response.ok) {
        setError(payload.error || "Could not fetch downloadable media for that link.");
        return;
      }

      setResult(payload);
    } catch {
      setError("Network error while reaching the downloader service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
        setError(null);
      }
    } catch {
      setError("Clipboard access was blocked. Paste the link manually with Ctrl+V.");
    }
  }

  function handleDownloadTriggered(filename: string) {
    if (!result) return;
    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: filename,
        platform: result.platform,
        sourceUrl: result.sourceUrl,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev.slice(0, 5),
    ]);
  }

  function handleDownloadAll() {
    if (!result) return;
    result.items.forEach((item, index) => {
      const topFormat = item.formats[0];
      if (!topFormat) return;
      const downloadUrl = buildDownloadProxyUrl(topFormat, result.title, index);
      window.setTimeout(() => {
        const anchor = document.createElement("a");
        anchor.href = downloadUrl;
        anchor.download = sanitizeFilename(
          index > 0 ? `${result.title}-${index + 1}` : result.title,
          topFormat.ext,
        );
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        handleDownloadTriggered(anchor.download);
      }, index * 350);
    });
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-14">
      {/* Header */}
      <section className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-xs font-semibold text-muted">
          <Sparkles size={14} className="text-coral" />
          High quality by default · Saves directly to your disk
        </div>
        <h1 className="mt-5 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">
          Download videos &amp; images from <span className="text-coral">one link</span>.
        </h1>
        <p className="mt-4 text-base leading-7 text-muted sm:text-lg">
          Paste a public link from X/Twitter, Pinterest, YouTube, Instagram, Facebook, Telegram, or
          a direct file URL. We fetch available formats and stream the highest quality straight to
          your device.
        </p>
      </section>

      {/* URL Input Card */}
      <section className="mx-auto mt-9 max-w-3xl rounded-3xl border border-line bg-panel p-4 shadow-xl shadow-black/5 sm:p-5">
        <form onSubmit={handleFetch} className="grid gap-3">
          <label htmlFor="media-url-input" className="sr-only">
            Video or image URL
          </label>
          <div className="relative flex items-center">
            <Link2 size={18} className="pointer-events-none absolute left-4 text-muted" />
            <input
              id="media-url-input"
              type="url"
              value={urlInput}
              onChange={(event) => {
                setUrlInput(event.target.value);
                if (error) setError(null);
              }}
              placeholder="https://x.com/... or https://www.pinterest.com/pin/..."
              autoComplete="off"
              className="h-14 w-full rounded-2xl border border-line bg-input pl-11 pr-24 text-sm font-medium text-foreground placeholder:text-muted/70 focus:border-coral focus:outline-none sm:text-base"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {urlInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput("");
                    setError(null);
                    setResult(null);
                  }}
                  className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-panel-hover hover:text-foreground"
                  aria-label="Clear URL"
                >
                  <X size={16} />
                </button>
              ) : null}
              <button
                type="button"
                onClick={handlePaste}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-panel px-3 text-xs font-semibold text-muted transition hover:bg-panel-hover hover:text-foreground"
                aria-label="Paste from clipboard"
              >
                <ClipboardPaste size={14} />
                <span className="hidden sm:inline">Paste</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex min-h-7 items-center gap-2 text-xs text-muted">
              {detectedPlatform ? (
                <>
                  <span>Detected:</span>
                  <PlatformBadge platform={detectedPlatform} showSupport />
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  Public links only · No account login stored
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="min-h-11 px-6"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Fetching media...
                </>
              ) : (
                <>
                  <Search size={16} />
                  Fetch media
                </>
              )}
            </Button>
          </div>
        </form>
      </section>

      {/* Error Message */}
      {error ? (
        <section
          role="alert"
          className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/8 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="leading-6">{error}</p>
        </section>
      ) : null}

      {/* Result Section */}
      {result ? (
        <section className="mt-10 rounded-3xl border border-line bg-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <PlatformBadge platform={result.platform} />
                {result.author ? (
                  <span className="text-xs font-medium text-muted">{result.author}</span>
                ) : null}
                {result.durationSeconds ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                    <Clock size={12} />
                    {formatDuration(result.durationSeconds)}
                  </span>
                ) : null}
              </div>
              <h2 className="mt-2 truncate text-xl font-bold tracking-tight sm:text-2xl">
                {result.title}
              </h2>
            </div>

            {result.items.length > 1 ? (
              <Button type="button" variant="secondary" onClick={handleDownloadAll}>
                <Download size={16} />
                Download all ({result.items.length})
              </Button>
            ) : null}
          </div>

          {result.warning ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-5 text-amber-800 dark:text-amber-300">
              <Info size={15} className="mt-0.5 shrink-0" />
              <p>{result.warning}</p>
            </div>
          ) : null}

          <div
            className={`mt-6 grid gap-5 ${
              result.items.length === 1
                ? "mx-auto max-w-xl"
                : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {result.items.map((item, index) => (
              <MediaItemCard
                key={item.id}
                item={item}
                index={index}
                total={result.items.length}
                title={result.title}
                onDownloadTriggered={handleDownloadTriggered}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Session History */}
      {history.length > 0 ? (
        <section className="mt-10 rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <History size={16} className="text-coral" />
              Recent downloads (this session)
            </h2>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-muted transition hover:bg-panel-hover hover:text-foreground"
            >
              <Trash2 size={13} />
              Clear
            </button>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {history.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span className="truncate font-medium">{entry.label}</span>
                <span className="flex items-center gap-2 text-xs text-muted">
                  <PlatformBadge platform={entry.platform} />
                  <span>{entry.timestamp}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Supported Platforms Grid */}
      <section className="mt-14">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-coral">
            Vercel compatibility
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">Supported platforms</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MEDIA_PLATFORMS.map((platform) => (
            <div
              key={platform.id}
              className="rounded-2xl border border-line bg-panel p-4"
            >
              <PlatformBadge platform={platform.id} showSupport />
              <p className="mt-2.5 text-xs leading-5 text-muted">{platform.description}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
