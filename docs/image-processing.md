# Image processing

Images are decoded locally with `createImageBitmap` and drawn with Canvas 2D. EXIF orientation is requested during decoding. Resize happens before splitting when enabled. Fit preserves all source content, fill crops centrally, and stretch maps directly to the destination.

Split dimensions use integer quotient/remainder distribution. Earlier slices receive one remainder pixel until exhausted, so a 1001-pixel image split four ways becomes 251, 250, 250, and 250 pixels. Grid calculations use the same rule on both axes. Gaps are removed from the distributable area; overlap expands adjacent source rectangles without exceeding the canvas.

Final outputs render at requested dimensions and are encoded as blobs. Supporting browsers use a module Web Worker with `OffscreenCanvas`, keeping full-resolution decode, resize, slicing, and encoding away from the UI thread. If workers or OffscreenCanvas fail, processing automatically falls back to the main-thread Canvas implementation. Blob URLs are used for previews and revoked on replacement or unmount.

Unequal split positions are stored as normalized divider percentages. During export, percentages are converted to integer pixel boundaries; the last boundary remains the exact image edge, so custom layouts do not lose pixels.
