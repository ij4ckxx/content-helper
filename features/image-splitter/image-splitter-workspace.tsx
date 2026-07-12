"use client";
/* eslint-disable @next/next/no-img-element -- previews use ephemeral local blob URLs */

import { useEffect, useMemo, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Check, Download, ImagePlus, LoaderCircle, Lock, RotateCcw, Scissors, Upload } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { RESIZE_PRESETS } from "@/constants/image";
import { calculateSlices } from "@/lib/canvas/calculate-slices";
import { processImage } from "@/lib/image/processing";
import { downloadBlob, formatBytes } from "@/lib/utils";
import { outputSettingsSchema, resizeSettingsSchema, splitSettingsSchema, validateImageFile } from "@/schemas/image";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { ProcessedImage, SplitMode } from "@/types/image";

export function ImageSplitterWorkspace() {
  const root = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ url: string; width: number; height: number } | null>(null);
  const [outputs, setOutputs] = useState<ProcessedImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [zipEnabled, setZipEnabled] = useState(false);
  const outputUrls = useRef(new Set<string>());
  const { split, resize, baseName, startNumber, format, quality, setSplit, setResize, setOutput, reset } = useWorkspaceStore(useShallow((state) => state));

  useGSAP(() => { gsap.from("[data-panel]", { opacity: 0, y: 14, duration: .45, stagger: .06, ease: "power2.out" }); }, { scope: root });
  useEffect(() => () => { outputUrls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  useEffect(() => {
    function paste(event: ClipboardEvent) { const item = [...event.clipboardData?.items ?? []].find((entry) => entry.type.startsWith("image/")); const pasted = item?.getAsFile(); if (pasted) void acceptFile(pasted); }
    window.addEventListener("paste", paste); return () => window.removeEventListener("paste", paste);
  });

  async function acceptFile(next: File) {
    setError(null);
    const invalid = validateImageFile(next); if (invalid) { setError(invalid); return; }
    try {
      const bitmap = await createImageBitmap(next, { imageOrientation: "from-image" });
      const url = URL.createObjectURL(next);
      outputs.forEach((output) => { URL.revokeObjectURL(output.url); outputUrls.current.delete(output.url); }); setOutputs([]);
      setFile(next); setPreview({ url, width: bitmap.width, height: bitmap.height }); bitmap.close();
      setOutput({ baseName: next.name.replace(/\.[^.]+$/, "") });
    } catch { setError("This image could not be decoded. Try exporting it as PNG, JPEG, or WebP."); }
  }
  async function generate() {
    if (!file) { setError("Choose an image before creating outputs."); return; }
    const settings = splitSettingsSchema.safeParse(split); const resizeResult = resizeSettingsSchema.safeParse(resize); const output = outputSettingsSchema.safeParse({ baseName, startNumber, format, quality });
    if (!settings.success || !resizeResult.success || !output.success) { setError(settings.error?.issues[0]?.message ?? resizeResult.error?.issues[0]?.message ?? output.error?.issues[0]?.message ?? "Review the settings."); return; }
    setBusy(true); setError(null);
    try { const next = await processImage({ file, split, resize, baseName, startNumber, format, quality }); outputs.forEach((item) => { URL.revokeObjectURL(item.url); outputUrls.current.delete(item.url); }); next.forEach((item) => outputUrls.current.add(item.url)); setOutputs(next); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Image processing failed."); }
    finally { setBusy(false); }
  }
  async function downloadSelected() {
    const selected = outputs.filter((output) => output.selected); if (!selected.length) return;
    if (zipEnabled) { const JSZip = (await import("jszip")).default; const zip = new JSZip(); selected.forEach((output) => zip.file(output.filename, output.blob)); downloadBlob(await zip.generateAsync({ type: "blob" }), `${baseName}-slices.zip`); return; }
    selected.forEach((output, index) => setTimeout(() => downloadBlob(output.blob, output.filename), index * 180));
  }
  function clear() { outputs.forEach((output) => { URL.revokeObjectURL(output.url); outputUrls.current.delete(output.url); }); setFile(null); setPreview(null); setOutputs([]); setError(null); reset(); }
  const sliceRects = useMemo(() => preview ? calculateSlices(resize.enabled ? resize.width : preview.width, resize.enabled ? resize.height : preview.height, split) : [], [preview, resize, split]);
  const canvasRatio = preview ? (resize.enabled ? resize.width / resize.height : preview.width / preview.height) : 16 / 9;
  const outputCount = split.mode === "grid" ? split.rows * split.columns : split.count;

  return <div ref={root} className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:py-8">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-coral">Image splitter</p><h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Cut one frame into perfect pieces.</h1><p className="mt-2 max-w-2xl text-muted">Pixel-accurate splits, resize presets, advanced spacing, and private browser-only processing.</p></div><div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-xs text-muted"><Lock size={13} className="text-emerald-500" /> Nothing leaves your browser</div></div>
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)_300px]">
      <aside data-panel className="space-y-5 rounded-2xl border border-line bg-panel p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <section><p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-muted">1 · Split layout</p><div className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1">{(["vertical","horizontal","grid"] as SplitMode[]).map((mode) => <button key={mode} type="button" onClick={() => setSplit({ mode })} className={`rounded-lg px-2 py-2 text-xs font-semibold capitalize ${split.mode === mode ? "bg-panel text-foreground shadow-sm" : "text-muted"}`}>{mode}</button>)}</div></section>
        {split.mode === "grid" ? <div className="grid grid-cols-2 gap-3"><Field label="Rows"><Input type="number" min={1} max={10} value={split.rows} onChange={(event) => setSplit({ rows: Number(event.target.value) })} /></Field><Field label="Columns"><Input type="number" min={1} max={10} value={split.columns} onChange={(event) => setSplit({ columns: Number(event.target.value) })} /></Field></div> : <Field label="Number of pieces" hint={`${outputCount} outputs`}><Input type="number" min={2} max={20} value={split.count} onChange={(event) => setSplit({ count: Number(event.target.value) })} /></Field>}
        <details className="group rounded-xl border border-line p-3"><summary className="cursor-pointer list-none text-sm font-semibold">Advanced split controls <span className="float-right text-muted group-open:rotate-45">+</span></summary><div className="mt-4 grid grid-cols-2 gap-3"><Field label="Gap (px)"><Input type="number" min={0} max={200} value={split.gap} onChange={(event) => setSplit({ gap: Number(event.target.value), overlap: 0 })} /></Field><Field label="Overlap (px)"><Input type="number" min={0} max={200} value={split.overlap} onChange={(event) => setSplit({ overlap: Number(event.target.value), gap: 0 })} /></Field></div></details>
        <section className="border-t border-line pt-5"><label className="flex items-center justify-between gap-3 text-sm font-semibold"><span>Resize before splitting</span><input type="checkbox" className="size-4 accent-coral" checked={resize.enabled} onChange={(event) => setResize({ enabled: event.target.checked })} /></label>{resize.enabled && <div className="mt-4 space-y-3"><Field label="Preset"><Select value={`${resize.width}x${resize.height}`} onChange={(event) => { const [width,height] = event.target.value.split("x").map(Number); setResize({ width,height }); }}><option value={`${resize.width}x${resize.height}`}>Custom · {resize.width} × {resize.height}</option>{RESIZE_PRESETS.map((preset) => <option key={preset.id} value={`${preset.width}x${preset.height}`}>{preset.label} · {preset.width} × {preset.height}</option>)}</Select></Field><div className="grid grid-cols-2 gap-3"><Field label="Width"><Input type="number" value={resize.width} onChange={(event) => setResize({ width: Number(event.target.value) })} /></Field><Field label="Height"><Input type="number" value={resize.height} onChange={(event) => setResize({ height: Number(event.target.value) })} /></Field></div><Field label="Resize mode"><Select value={resize.mode} onChange={(event) => setResize({ mode: event.target.value as typeof resize.mode })}><option value="fit">Fit</option><option value="fill">Fill / crop</option><option value="stretch">Stretch</option></Select></Field></div>}</section>
      </aside>
      <main data-panel className="min-w-0 rounded-2xl border border-line bg-panel p-3 sm:p-4"><div className={`relative grid min-h-[390px] place-items-center overflow-hidden rounded-xl border ${dragging ? "border-coral bg-coral/5" : "border-line"} checkerboard`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); const next = event.dataTransfer.files[0]; if (next) void acceptFile(next); }}>
        {!preview ? <button type="button" onClick={() => fileInput.current?.click()} className="m-6 grid max-w-md place-items-center rounded-2xl border border-dashed border-white/25 bg-black/35 px-8 py-14 text-center text-white backdrop-blur-sm"><span className="grid size-14 place-items-center rounded-2xl bg-coral"><ImagePlus /></span><strong className="mt-5 text-lg">Drop an image here</strong><span className="mt-2 text-sm text-white/65">or choose a PNG, JPEG, or WebP · paste also works</span></button> : <div className="relative max-h-[70vh] max-w-full" style={{ aspectRatio: canvasRatio }}><img src={preview.url} alt="Selected image preview" className="h-full max-h-[70vh] w-full object-contain" />{sliceRects.map((rect, index) => <div key={`${rect.x}-${rect.y}`} className="pointer-events-none absolute border border-coral/80" style={{ left: `${rect.x / (resize.enabled ? resize.width : preview.width) * 100}%`, top: `${rect.y / (resize.enabled ? resize.height : preview.height) * 100}%`, width: `${rect.width / (resize.enabled ? resize.width : preview.width) * 100}%`, height: `${rect.height / (resize.enabled ? resize.height : preview.height) * 100}%` }}><span className="absolute left-1 top-1 grid size-6 place-items-center rounded-md bg-coral text-xs font-bold text-white">{index + 1}</span></div>)}</div>}
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const next = event.target.files?.[0]; if (next) void acceptFile(next); }} />
      </div>{file && <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted"><span className="font-semibold text-foreground">{file.name}</span><span>{formatBytes(file.size)}</span><span>{preview?.width} × {preview?.height}</span><button className="ml-auto inline-flex items-center gap-1 hover:text-foreground" onClick={() => fileInput.current?.click()}><Upload size={13} /> Replace</button></div>}{error && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/8 p-3 text-sm text-red-500" role="alert">{error}</div>}</main>
      <aside data-panel className="space-y-5 rounded-2xl border border-line bg-panel p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"><section><p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-muted">2 · Output</p><Field label="Base filename" hint={`Preview: ${baseName || "image"}${startNumber}, ${baseName || "image"}${startNumber + 1}…`}><Input value={baseName} onChange={(event) => setOutput({ baseName: event.target.value })} /></Field><div className="mt-3 grid grid-cols-2 gap-3"><Field label="Start at"><Input type="number" min={0} value={startNumber} onChange={(event) => setOutput({ startNumber: Number(event.target.value) })} /></Field><Field label="Format"><Select value={format} onChange={(event) => setOutput({ format: event.target.value as typeof format })}><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></Select></Field></div></section>
        {format !== "image/png" && <Field label={`Quality · ${Math.round(quality * 100)}%`}><input className="w-full accent-coral" type="range" min={.1} max={1} step={.01} value={quality} onChange={(event) => setOutput({ quality: Number(event.target.value) })} /></Field>}
        <Button className="w-full" onClick={() => void generate()} disabled={!file || busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : <Scissors size={17} />}{busy ? "Processing…" : `Create ${outputCount} pieces`}</Button>
        <section className="border-t border-line pt-5"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold">Prepared files</p><span className="rounded-full bg-background px-2 py-1 text-xs text-muted">{outputs.length}</span></div>{!outputs.length ? <div className="rounded-xl border border-dashed border-line p-5 text-center text-sm text-muted">Your output previews will appear here.</div> : <div className="grid max-h-72 gap-2 overflow-y-auto">{outputs.map((output) => <label key={output.id} className="flex items-center gap-3 rounded-xl border border-line p-2"><input type="checkbox" checked={output.selected} onChange={() => setOutputs((items) => items.map((item) => item.id === output.id ? { ...item, selected: !item.selected } : item))} className="size-4 accent-coral" /><img src={output.url} alt="" className="size-12 rounded-lg bg-black object-contain" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{output.filename}</span><span className="text-[11px] text-muted">{output.width} × {output.height}</span></span><Check size={14} className="text-emerald-500" /></label>)}</div>}</section>
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={zipEnabled} onChange={(event) => setZipEnabled(event.target.checked)} className="size-4 accent-coral" /> Download as one ZIP</label><Button variant="secondary" className="w-full" disabled={!outputs.some((output) => output.selected)} onClick={() => void downloadSelected()}><Download size={17} /> Download selected</Button><Button variant="ghost" className="w-full" onClick={clear}><RotateCcw size={16} /> Reset workspace</Button>
      </aside>
    </div>
  </div>;
}
