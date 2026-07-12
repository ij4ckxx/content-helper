# Image processing

Images are decoded locally with `createImageBitmap` and drawn with Canvas 2D. EXIF orientation is requested during decoding. Resize happens before splitting when enabled. Fit preserves all source content, fill crops centrally, and stretch maps directly to the destination.

Split dimensions use integer quotient/remainder distribution. Earlier slices receive one remainder pixel until exhausted, so a 1001-pixel image split four ways becomes 251, 250, 250, and 250 pixels. Grid calculations use the same rule on both axes. Gaps are removed from the distributable area; overlap expands adjacent source rectangles without exceeding the canvas.

Final outputs render at requested dimensions and are encoded as blobs. Supporting browsers use a module Web Worker with `OffscreenCanvas`, keeping full-resolution decode, resize, slicing, and encoding away from the UI thread. If workers or OffscreenCanvas fail, processing automatically falls back to the main-thread Canvas implementation. Blob URLs are used for previews and revoked on replacement or unmount.

Unequal split positions are stored as normalized divider percentages. During export, percentages are converted to integer pixel boundaries; the last boundary remains the exact image edge, so custom layouts do not lose pixels.

Manual crops are stored as normalized source coordinates and converted to clamped integer pixels only during full-resolution processing. Cropping is non-destructive and happens before optional resize and splitting. Ratio presets center the largest crop that fits the source.

Shape masks run after each slice is calculated. Square and circle outputs use a centered square source region; rounded rectangles retain the slice dimensions. Circle and rounded output edges remain transparent for PNG/WebP. JPEG output fills transparent mask areas with the configured background before encoding.

Resize ordering is explicit. “Resize source, then split” creates the target canvas once and divides it. “Split first, resize each output” calculates source slices first and gives every piece the complete target dimensions. Fit/fill rendering supports nine-point focal alignment, inner padding, transparent or solid backgrounds, and a blurred-source background with an optional dark overlay. Safe-area guides exist only in the React preview layer and never reach either export renderer.

Output rectangles can be numbered row-major, column-major, right-to-left by row, bottom-up, or fully reversed. Filename generation applies a validated separator and optional zero padding after ordering, so preview labels and exported names use the same sequence.
