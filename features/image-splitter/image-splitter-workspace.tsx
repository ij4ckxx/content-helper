"use client";
/* eslint-disable @next/next/no-img-element -- previews use ephemeral local blob URLs */

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Check, Crop, Download, ImagePlus, LoaderCircle, Lock, Redo2, RotateCcw, Scissors, Shapes, Undo2, Upload } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { RESIZE_PRESETS } from "@/constants/image";
import { calculateSlices, equalDividers } from "@/lib/canvas/calculate-slices";
import { cropForAspect } from "@/lib/canvas/crop-image";
import { processImageWithWorker } from "@/workers/worker-client";
import { downloadBlob, formatBytes } from "@/lib/utils";
import { cropSettingsSchema, maskSettingsSchema, outputSettingsSchema, resizeSettingsSchema, splitSettingsSchema, validateImageFile } from "@/schemas/image";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { CropAspect, CropSettings, OutputShape, ProcessedImage, SplitMode } from "@/types/image";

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
  const [cropEditing, setCropEditing] = useState(false);
  const outputUrls = useRef(new Set<string>());
  const { split, resize, crop, mask, baseName, startNumber, format, quality, history, future, setSplit, setResize, setCrop, setMask, setOutput, undo, redo, reset } = useWorkspaceStore(useShallow((state) => state));

  useGSAP(() => { gsap.from("[data-panel]", { opacity: 0, y: 14, duration: .45, stagger: .06, ease: "power2.out" }); }, { scope: root });
  useEffect(() => () => { outputUrls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  useEffect(() => {
    function paste(event: ClipboardEvent) { const item = [...event.clipboardData?.items ?? []].find((entry) => entry.type.startsWith("image/")); const pasted = item?.getAsFile(); if (pasted) void acceptFile(pasted); }
    window.addEventListener("paste", paste); return () => window.removeEventListener("paste", paste);
  });
  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable=true]")) return;
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
      event.preventDefault();
      if (event.shiftKey) redo(); else undo();
    }
    window.addEventListener("keydown", shortcut); return () => window.removeEventListener("keydown", shortcut);
  }, [redo, undo]);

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
    const settings = splitSettingsSchema.safeParse(split); const resizeResult = resizeSettingsSchema.safeParse(resize); const cropResult = cropSettingsSchema.safeParse(crop); const maskResult = maskSettingsSchema.safeParse(mask); const output = outputSettingsSchema.safeParse({ baseName, startNumber, format, quality });
    if (!settings.success || !resizeResult.success || !cropResult.success || !maskResult.success || !output.success) { setError(settings.error?.issues[0]?.message ?? resizeResult.error?.issues[0]?.message ?? cropResult.error?.issues[0]?.message ?? maskResult.error?.issues[0]?.message ?? output.error?.issues[0]?.message ?? "Review the settings."); return; }
    setBusy(true); setError(null);
    try { const next = await processImageWithWorker({ file, split, resize, crop, mask, baseName, startNumber, format, quality }); outputs.forEach((item) => { URL.revokeObjectURL(item.url); outputUrls.current.delete(item.url); }); next.forEach((item) => outputUrls.current.add(item.url)); setOutputs(next); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Image processing failed."); }
    finally { setBusy(false); }
  }
  async function downloadSelected() {
    const selected = outputs.filter((output) => output.selected); if (!selected.length) return;
    if (zipEnabled) { const JSZip = (await import("jszip")).default; const zip = new JSZip(); selected.forEach((output) => zip.file(output.filename, output.blob)); downloadBlob(await zip.generateAsync({ type: "blob" }), `${baseName}-slices.zip`); return; }
    selected.forEach((output, index) => setTimeout(() => downloadBlob(output.blob, output.filename), index * 180));
  }
  function clear() { outputs.forEach((output) => { URL.revokeObjectURL(output.url); outputUrls.current.delete(output.url); }); setFile(null); setPreview(null); setOutputs([]); setError(null); reset(); }
  const workingWidth = preview ? resize.enabled ? resize.width : Math.max(1, Math.round(preview.width * (crop.enabled ? crop.width : 1))) : 1;
  const workingHeight = preview ? resize.enabled ? resize.height : Math.max(1, Math.round(preview.height * (crop.enabled ? crop.height : 1))) : 1;
  const sliceRects = useMemo(() => preview ? calculateSlices(workingWidth, workingHeight, split) : [], [preview, workingWidth, workingHeight, split]);
  const canvasRatio = preview ? (resize.enabled ? resize.width / resize.height : preview.width / preview.height) : 16 / 9;
  const outputCount = split.mode === "grid" ? split.rows * split.columns : split.count;
  const verticalCount = split.mode === "vertical" ? split.count : split.mode === "grid" ? split.columns : 1;
  const horizontalCount = split.mode === "horizontal" ? split.count : split.mode === "grid" ? split.rows : 1;
  const verticalDividers = split.verticalDividers.length === verticalCount - 1 ? split.verticalDividers : equalDividers(verticalCount);
  const horizontalDividers = split.horizontalDividers.length === horizontalCount - 1 ? split.horizontalDividers : equalDividers(horizontalCount);
  const viewport = crop.enabled && !resize.enabled ? { x: crop.x, y: crop.y, width: crop.width, height: crop.height } : { x: 0, y: 0, width: 1, height: 1 };

  function applyCropAspect(aspect: CropAspect) {
    if (!preview || aspect === "free") { setCrop({ aspect }); return; }
    const ratio = aspect === "original" ? preview.width / preview.height : aspect === "16:9" ? 16 / 9 : aspect === "9:16" ? 9 / 16 : aspect === "1:1" ? 1 : crop.customAspect;
    setCrop({ enabled: true, aspect, ...cropForAspect(preview.width, preview.height, ratio) }); setCropEditing(true);
  }

  return <div ref={root} className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:py-8">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-coral">Image splitter</p><h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Cut one frame into perfect pieces.</h1><p className="mt-2 max-w-2xl text-muted">Pixel-accurate splits, resize presets, advanced spacing, and private browser-only processing.</p></div><div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-xs text-muted"><Lock size={13} className="text-emerald-500" /> Nothing leaves your browser</div></div>
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)_300px]">
      <aside data-panel className="space-y-5 rounded-2xl border border-line bg-panel p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <section><p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-muted">1 · Split layout</p><div className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1">{(["vertical","horizontal","grid"] as SplitMode[]).map((mode) => <button key={mode} type="button" onClick={() => setSplit({ mode })} className={`rounded-lg px-2 py-2 text-xs font-semibold capitalize ${split.mode === mode ? "bg-panel text-foreground shadow-sm" : "text-muted"}`}>{mode}</button>)}</div></section>
        {split.mode === "grid" ? <div className="grid grid-cols-2 gap-3"><Field label="Rows"><Input type="number" min={1} max={10} value={split.rows} onChange={(event) => setSplit({ rows: Number(event.target.value) })} /></Field><Field label="Columns"><Input type="number" min={1} max={10} value={split.columns} onChange={(event) => setSplit({ columns: Number(event.target.value) })} /></Field></div> : <Field label="Number of pieces" hint={`${outputCount} outputs`}><Input type="number" min={2} max={20} value={split.count} onChange={(event) => setSplit({ count: Number(event.target.value) })} /></Field>}
        <details className="group rounded-xl border border-line p-3"><summary className="cursor-pointer list-none text-sm font-semibold">Advanced split controls <span className="float-right text-muted group-open:rotate-45">+</span></summary><div className="mt-4 grid grid-cols-2 gap-3"><Field label="Gap (px)"><Input type="number" min={0} max={200} value={split.gap} onChange={(event) => setSplit({ gap: Number(event.target.value), overlap: 0 })} /></Field><Field label="Overlap (px)"><Input type="number" min={0} max={200} value={split.overlap} onChange={(event) => setSplit({ overlap: Number(event.target.value), gap: 0 })} /></Field></div><p className="mt-3 text-xs leading-5 text-muted">Drag the coral divider lines on the preview, or focus one and use the arrow keys.</p><button type="button" className="mt-2 text-xs font-semibold text-coral hover:underline" onClick={() => setSplit({ verticalDividers: [], horizontalDividers: [] })}>Distribute equally</button></details>
        <details className="group rounded-xl border border-line p-3"><summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Crop size={15} /> Manual crop <span className="ml-auto text-muted group-open:rotate-45">+</span></summary><label className="mt-4 flex items-center justify-between gap-3 text-sm"><span>Crop before splitting</span><input type="checkbox" className="size-4 accent-coral" checked={crop.enabled} onChange={(event) => { setCrop({ enabled: event.target.checked }); setCropEditing(event.target.checked); }} /></label>{crop.enabled && <div className="mt-4 space-y-3"><Field label="Aspect ratio"><Select value={crop.aspect} onChange={(event) => applyCropAspect(event.target.value as CropAspect)}><option value="free">Free crop</option><option value="original">Original ratio</option><option value="16:9">Landscape · 16:9</option><option value="9:16">Portrait · 9:16</option><option value="1:1">Square · 1:1</option><option value="custom">Custom ratio</option></Select></Field>{crop.aspect === "custom" && <Field label="Custom ratio"><Input type="number" min="0.01" step="0.01" value={crop.customAspect} onChange={(event) => { const customAspect = Number(event.target.value); setCrop({ customAspect }); if (preview && customAspect > 0) setCrop({ customAspect, ...cropForAspect(preview.width, preview.height, customAspect) }); }} /></Field>}<div className="grid grid-cols-2 gap-2">{(["x","y","width","height"] as const).map((key) => <Field key={key} label={`${key === "x" ? "Left" : key === "y" ? "Top" : key[0].toUpperCase()+key.slice(1)} (%)`}><Input type="number" min={0} max={100} step={1} value={Math.round(crop[key] * 100)} onChange={(event) => { const value = Number(event.target.value) / 100; if (key === "x") setCrop({ x: Math.max(0, Math.min(1 - crop.width, value)) }); else if (key === "y") setCrop({ y: Math.max(0, Math.min(1 - crop.height, value)) }); else if (key === "width") setCrop({ width: Math.max(.01, Math.min(1 - crop.x, value)) }); else setCrop({ height: Math.max(.01, Math.min(1 - crop.y, value)) }); }} /></Field>)}</div><div className="grid grid-cols-2 gap-2"><Button variant="secondary" className="px-2" onClick={() => setCropEditing(!cropEditing)}>{cropEditing ? "Confirm crop" : "Edit crop"}</Button><Button variant="ghost" className="px-2" onClick={() => { setCrop({ x: 0, y: 0, width: 1, height: 1, aspect: "free" }); setCropEditing(true); }}>Reset crop</Button></div><button type="button" className="w-full text-center text-xs font-semibold text-muted hover:text-red-500" onClick={() => { setCrop({ enabled: false, x: 0, y: 0, width: 1, height: 1, aspect: "free" }); setCropEditing(false); }}>Cancel crop</button></div>}</details>
        <details className="group rounded-xl border border-line p-3"><summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Shapes size={15} /> Output shape <span className="ml-auto text-muted group-open:rotate-45">+</span></summary><div className="mt-4 grid grid-cols-2 gap-2">{(["rectangle","square","circle","rounded"] as OutputShape[]).map((shape) => <button type="button" key={shape} onClick={() => setMask({ shape })} className={`min-h-10 rounded-xl border px-2 text-xs font-semibold capitalize ${mask.shape === shape ? "border-coral bg-coral/10 text-coral" : "border-line hover:bg-background"}`}>{shape === "rounded" ? "Rounded rect" : shape}</button>)}</div>{mask.shape === "rounded" && <div className="mt-3"><Field label={`Corner radius · ${mask.cornerRadius}px`}><input className="w-full accent-coral" type="range" min={0} max={200} value={mask.cornerRadius} onChange={(event) => setMask({ cornerRadius: Number(event.target.value) })} /></Field></div>}{format === "image/jpeg" && (mask.shape === "circle" || mask.shape === "rounded") && <div className="mt-3"><Field label="JPEG mask background"><div className="flex gap-2"><input aria-label="Mask background color" type="color" className="h-10 w-12 rounded-lg border border-line bg-input p-1" value={mask.background} onChange={(event) => setMask({ background: event.target.value })} /><Input value={mask.background} onChange={(event) => setMask({ background: event.target.value })} /></div></Field></div>}<p className="mt-3 text-xs leading-5 text-muted">Circle and rounded masks keep transparent edges in PNG and WebP.</p></details>
        <div className="flex gap-2"><Button variant="secondary" className="min-w-0 flex-1 px-2" disabled={!history.length} onClick={undo} title="Undo (Ctrl/Cmd + Z)"><Undo2 size={15} /> Undo</Button><Button variant="secondary" className="min-w-0 flex-1 px-2" disabled={!future.length} onClick={redo} title="Redo (Ctrl/Cmd + Shift + Z)"><Redo2 size={15} /> Redo</Button></div>
        <section className="border-t border-line pt-5"><label className="flex items-center justify-between gap-3 text-sm font-semibold"><span>Resize before splitting</span><input type="checkbox" className="size-4 accent-coral" checked={resize.enabled} onChange={(event) => setResize({ enabled: event.target.checked })} /></label>{resize.enabled && <div className="mt-4 space-y-3"><Field label="Preset"><Select value={`${resize.width}x${resize.height}`} onChange={(event) => { const [width,height] = event.target.value.split("x").map(Number); setResize({ width,height }); }}><option value={`${resize.width}x${resize.height}`}>Custom · {resize.width} × {resize.height}</option>{RESIZE_PRESETS.map((preset) => <option key={preset.id} value={`${preset.width}x${preset.height}`}>{preset.label} · {preset.width} × {preset.height}</option>)}</Select></Field><div className="grid grid-cols-2 gap-3"><Field label="Width"><Input type="number" value={resize.width} onChange={(event) => setResize({ width: Number(event.target.value) })} /></Field><Field label="Height"><Input type="number" value={resize.height} onChange={(event) => setResize({ height: Number(event.target.value) })} /></Field></div><Field label="Resize mode"><Select value={resize.mode} onChange={(event) => setResize({ mode: event.target.value as typeof resize.mode })}><option value="fit">Fit</option><option value="fill">Fill / crop</option><option value="stretch">Stretch</option></Select></Field></div>}</section>
      </aside>
      <main data-panel className="min-w-0 rounded-2xl border border-line bg-panel p-3 sm:p-4"><div className={`relative grid min-h-[390px] place-items-center overflow-hidden rounded-xl border ${dragging ? "border-coral bg-coral/5" : "border-line"} checkerboard`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); const next = event.dataTransfer.files[0]; if (next) void acceptFile(next); }}>
        {!preview ? <button type="button" onClick={() => fileInput.current?.click()} className="m-6 grid max-w-md place-items-center rounded-2xl border border-dashed border-white/25 bg-black/35 px-8 py-14 text-center text-white backdrop-blur-sm"><span className="grid size-14 place-items-center rounded-2xl bg-coral"><ImagePlus /></span><strong className="mt-5 text-lg">Drop an image here</strong><span className="mt-2 text-sm text-white/65">or choose a PNG, JPEG, or WebP · paste also works</span></button> : <div className="relative max-h-[70vh] max-w-full touch-none overflow-hidden" style={{ aspectRatio: canvasRatio }}><img src={preview.url} alt="Selected image preview" className="pointer-events-none h-full max-h-[70vh] w-full object-contain" />{!cropEditing && sliceRects.map((rect, index) => <div key={`${rect.x}-${rect.y}`} className="pointer-events-none absolute border border-coral/65" style={{ left: `${(viewport.x + rect.x / workingWidth * viewport.width) * 100}%`, top: `${(viewport.y + rect.y / workingHeight * viewport.height) * 100}%`, width: `${rect.width / workingWidth * viewport.width * 100}%`, height: `${rect.height / workingHeight * viewport.height * 100}%`, borderRadius: mask.shape === "circle" ? "999px" : mask.shape === "rounded" ? `${Math.min(30, mask.cornerRadius / 2)}px` : undefined }}><span className="absolute left-1 top-1 grid size-6 place-items-center rounded-md bg-coral text-xs font-bold text-white">{index + 1}</span></div>)}{!cropEditing && <div className="pointer-events-none absolute" style={{ left: `${viewport.x * 100}%`, top: `${viewport.y * 100}%`, width: `${viewport.width * 100}%`, height: `${viewport.height * 100}%` }}>{verticalCount > 1 && <DividerHandles axis="vertical" values={verticalDividers} onCommit={(verticalDividers) => setSplit({ verticalDividers })} />}{horizontalCount > 1 && <DividerHandles axis="horizontal" values={horizontalDividers} onCommit={(horizontalDividers) => setSplit({ horizontalDividers })} />}</div>}{crop.enabled && cropEditing && <CropOverlay value={crop} onCommit={(next) => setCrop(next)} />}</div>}
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const next = event.target.files?.[0]; if (next) void acceptFile(next); }} />
      </div>{file && <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted"><span className="font-semibold text-foreground">{file.name}</span><span>{formatBytes(file.size)}</span><span>{preview?.width} × {preview?.height}</span><button className="ml-auto inline-flex items-center gap-1 hover:text-foreground" onClick={() => fileInput.current?.click()}><Upload size={13} /> Replace</button></div>}{error && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/8 p-3 text-sm text-red-500" role="alert">{error}</div>}</main>
      <aside data-panel className="space-y-5 rounded-2xl border border-line bg-panel p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"><section><p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-muted">2 · Output</p><Field label="Base filename" hint={`Preview: ${baseName || "image"}${startNumber}, ${baseName || "image"}${startNumber + 1}…`}><Input value={baseName} onChange={(event) => setOutput({ baseName: event.target.value })} /></Field><div className="mt-3 grid grid-cols-2 gap-3"><Field label="Start at"><Input type="number" min={0} value={startNumber} onChange={(event) => setOutput({ startNumber: Number(event.target.value) })} /></Field><Field label="Format"><Select value={format} onChange={(event) => setOutput({ format: event.target.value as typeof format })}><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></Select></Field></div></section>
        {format !== "image/png" && <Field label={`Quality · ${Math.round(quality * 100)}%`}><input className="w-full accent-coral" type="range" min={.1} max={1} step={.01} value={quality} onChange={(event) => setOutput({ quality: Number(event.target.value) })} /></Field>}
        <Button className="w-full" onClick={() => void generate()} disabled={!file || busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : <Scissors size={17} />}{busy ? "Processing…" : `Create ${outputCount} pieces`}</Button>
        <section className="border-t border-line pt-5"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold">Prepared files</p><span className="rounded-full bg-background px-2 py-1 text-xs text-muted">{outputs.length}</span></div>{!outputs.length ? <div className="rounded-xl border border-dashed border-line p-5 text-center text-sm text-muted">Your output previews will appear here.</div> : <div className="grid max-h-72 gap-2 overflow-y-auto">{outputs.map((output) => <label key={output.id} className="flex items-center gap-3 rounded-xl border border-line p-2"><input type="checkbox" checked={output.selected} onChange={() => setOutputs((items) => items.map((item) => item.id === output.id ? { ...item, selected: !item.selected } : item))} className="size-4 accent-coral" /><img src={output.url} alt="" className="size-12 bg-black object-contain" style={{ borderRadius: mask.shape === "circle" ? "999px" : mask.shape === "rounded" ? `${Math.min(mask.cornerRadius, 16)}px` : "8px" }} /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{output.filename}</span><span className="text-[11px] text-muted">{output.width} × {output.height}</span></span><Check size={14} className="text-emerald-500" /></label>)}</div>}</section>
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={zipEnabled} onChange={(event) => setZipEnabled(event.target.checked)} className="size-4 accent-coral" /> Download as one ZIP</label><Button variant="secondary" className="w-full" disabled={!outputs.some((output) => output.selected)} onClick={() => void downloadSelected()}><Download size={17} /> Download selected</Button><Button variant="ghost" className="w-full" onClick={clear}><RotateCcw size={16} /> Reset workspace</Button>
      </aside>
    </div>
  </div>;
}

function DividerHandles({ axis, values, onCommit }: { axis: "vertical" | "horizontal"; values: number[]; onCommit: (values: number[]) => void }) {
  const [draft, setDraft] = useState<number[] | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const current = draft ?? values;

  function positionFromPointer(event: PointerEvent<HTMLButtonElement>, index: number, commit = false) {
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect(); if (!bounds) return;
    const raw = axis === "vertical" ? (event.clientX - bounds.left) / bounds.width : (event.clientY - bounds.top) / bounds.height;
    update(index, raw, commit);
  }
  function update(index: number, raw: number, commit: boolean) {
    const source = [...(draft ?? values)];
    const minimum = index === 0 ? .03 : source[index - 1] + .03;
    const maximum = index === source.length - 1 ? .97 : source[index + 1] - .03;
    source[index] = Math.min(maximum, Math.max(minimum, raw));
    setDraft(source); if (commit) { onCommit(source); setDraft(null); }
  }
  function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const decrease = axis === "vertical" ? event.key === "ArrowLeft" : event.key === "ArrowUp";
    const increase = axis === "vertical" ? event.key === "ArrowRight" : event.key === "ArrowDown";
    if (!decrease && !increase && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault(); const step = event.shiftKey ? .05 : .01;
    const next = event.key === "Home" ? .03 : event.key === "End" ? .97 : current[index] + (increase ? step : -step);
    update(index, next, true);
  }
  return <>{current.map((value, index) => <button key={index} type="button" aria-label={`${axis === "vertical" ? "Vertical" : "Horizontal"} divider ${index + 1}`} aria-valuemin={3} aria-valuemax={97} aria-valuenow={Math.round(value * 100)} role="slider" className={`absolute z-10 touch-none focus-visible:outline-none ${axis === "vertical" ? "inset-y-0 w-6 -translate-x-1/2 cursor-col-resize" : "inset-x-0 h-6 -translate-y-1/2 cursor-row-resize"}`} style={axis === "vertical" ? { left: `${value * 100}%` } : { top: `${value * 100}%` }} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setActiveIndex(index); setDraft([...values]); positionFromPointer(event, index); }} onPointerMove={(event) => { if (activeIndex === index && event.currentTarget.hasPointerCapture(event.pointerId)) positionFromPointer(event, index); }} onPointerUp={(event) => { if (activeIndex !== index) return; positionFromPointer(event, index, true); setActiveIndex(null); }} onPointerCancel={() => { setDraft(null); setActiveIndex(null); }} onKeyDown={(event) => keyDown(event, index)}><span className={`absolute rounded-full bg-coral shadow-[0_0_0_2px_rgba(255,255,255,.7)] transition-transform hover:scale-110 ${axis === "vertical" ? "inset-y-0 left-1/2 w-0.5 -translate-x-1/2" : "inset-x-0 top-1/2 h-0.5 -translate-y-1/2"}`} /><span className="absolute left-1/2 top-1/2 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-coral text-[9px] font-bold text-white">{index + 1}</span></button>)}</>;
}

function CropOverlay({ value, onCommit }: { value: CropSettings; onCommit: (value: CropSettings) => void }) {
  const [draft, setDraft] = useState<CropSettings | null>(null);
  const [drag, setDrag] = useState<{ type: "move" | "resize"; startX: number; startY: number; value: CropSettings } | null>(null);
  const current = draft ?? value;

  function fromPointer(event: PointerEvent<HTMLElement>, state: NonNullable<typeof drag>) {
    const surface = state.type === "resize" ? event.currentTarget.parentElement?.parentElement : event.currentTarget.parentElement;
    const bounds = surface?.getBoundingClientRect(); if (!bounds) return state.value;
    const deltaX = (event.clientX - state.startX) / bounds.width; const deltaY = (event.clientY - state.startY) / bounds.height;
    if (state.type === "move") return { ...state.value, x: Math.max(0, Math.min(1 - state.value.width, state.value.x + deltaX)), y: Math.max(0, Math.min(1 - state.value.height, state.value.y + deltaY)) };
    let width = Math.max(.05, Math.min(1 - state.value.x, state.value.width + deltaX));
    let height = Math.max(.05, Math.min(1 - state.value.y, state.value.height + deltaY));
    if (state.value.aspect !== "free") { const normalizedRatio = state.value.width / state.value.height; height = Math.min(1 - state.value.y, width / normalizedRatio); width = height * normalizedRatio; }
    return { ...state.value, width, height };
  }
  function moveKeyboard(event: KeyboardEvent<HTMLElement>) {
    const step = event.shiftKey ? .05 : .01; let x = value.x; let y = value.y;
    if (event.key === "ArrowLeft") x -= step; else if (event.key === "ArrowRight") x += step; else if (event.key === "ArrowUp") y -= step; else if (event.key === "ArrowDown") y += step; else return;
    event.preventDefault(); onCommit({ ...value, x: Math.max(0, Math.min(1 - value.width, x)), y: Math.max(0, Math.min(1 - value.height, y)) });
  }
  return <div role="slider" tabIndex={0} aria-label="Crop area position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(current.x * 100)} aria-valuetext={`${Math.round(current.x * 100)}% from left, ${Math.round(current.y * 100)}% from top`} className="absolute z-20 cursor-move border-2 border-white shadow-[0_0_0_1px_var(--coral),0_0_0_9999px_rgba(0,0,0,.62)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral" style={{ left: `${current.x * 100}%`, top: `${current.y * 100}%`, width: `${current.width * 100}%`, height: `${current.height * 100}%` }} onKeyDown={moveKeyboard} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); const next = { type: "move" as const, startX: event.clientX, startY: event.clientY, value: current }; setDrag(next); setDraft(current); }} onPointerMove={(event) => { if (!drag || drag.type !== "move" || !event.currentTarget.hasPointerCapture(event.pointerId)) return; setDraft(fromPointer(event, drag)); }} onPointerUp={(event) => { if (!drag || drag.type !== "move") return; const next = fromPointer(event, drag); onCommit(next); setDraft(null); setDrag(null); }} onPointerCancel={() => { setDraft(null); setDrag(null); }}>
    <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-1 text-[10px] font-bold text-white">{Math.round(current.width * 100)} × {Math.round(current.height * 100)}%</span>
    <button type="button" aria-label="Resize crop area" className="absolute -bottom-3 -right-3 grid size-7 cursor-nwse-resize place-items-center rounded-full bg-coral text-xs font-bold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" onPointerDown={(event) => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); const next = { type: "resize" as const, startX: event.clientX, startY: event.clientY, value: current }; setDrag(next); setDraft(current); }} onPointerMove={(event) => { if (!drag || drag.type !== "resize" || !event.currentTarget.hasPointerCapture(event.pointerId)) return; setDraft(fromPointer(event, drag)); }} onPointerUp={(event) => { if (!drag || drag.type !== "resize") return; const next = fromPointer(event, drag); onCommit(next); setDraft(null); setDrag(null); }} onKeyDown={(event) => { const step = event.shiftKey ? .05 : .01; let width = value.width; let height = value.height; if (event.key === "ArrowLeft") width -= step; else if (event.key === "ArrowRight") width += step; else if (event.key === "ArrowUp") height -= step; else if (event.key === "ArrowDown") height += step; else return; event.preventDefault(); onCommit({ ...value, width: Math.max(.05, Math.min(1 - value.x, width)), height: Math.max(.05, Math.min(1 - value.y, height)), aspect: "free" }); }}>↘</button>
  </div>;
}
