# Image processing

Images are decoded locally with `createImageBitmap` and drawn with Canvas 2D. EXIF orientation is requested during decoding. Resize happens before splitting when enabled. Fit preserves all source content, fill crops centrally, and stretch maps directly to the destination.

Split dimensions use integer quotient/remainder distribution. Earlier slices receive one remainder pixel until exhausted, so a 1001-pixel image split four ways becomes 251, 250, 250, and 250 pixels. Grid calculations use the same rule on both axes. Gaps are removed from the distributable area; overlap expands adjacent source rectangles without exceeding the canvas.

Final outputs render at requested dimensions and are encoded with `canvas.toBlob`. Blob URLs are used for previews and revoked on replacement or unmount.
