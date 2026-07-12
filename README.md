# Frameforge

Frameforge is a private, browser-based visual production workspace for creator images. It splits images with pixel accuracy, resizes them to social presets, processes local batches, and organizes project storyboards. Source images are never uploaded to a server.

## Implemented product areas

- V1–2: image upload, paste/drop, vertical/horizontal/grid splitting, unequal draggable dividers, non-destructive crop, rectangle/square/circle/rounded masks, undo/redo, ordered and padded naming, gap/overlap, PNG/JPEG/WebP, separate or ZIP download
- V3: resize-before-split or resize-each-output, focal alignment, padding, solid/transparent/blurred backgrounds, safe-area preview guides, and a standalone preset tool
- V4: local batch queue, reorder/skip, progress/cancellation, consistent naming, ZIP export
- V5: IndexedDB projects, scenes, image metadata, equal timings, local autosave, validated JSON import, and JSON/CSV/TXT/PDF export

## Development

Requires a current Node.js release supported by Next.js 16.

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

## Architecture

Route pages and layouts remain Server Components. Browser-only work lives in focused client workspaces under `features/`. Pure calculations and Canvas processing live in `lib/`, shared validation in `schemas/`, and persisted lightweight workspace preferences in Zustand. Project data is validated and stored in IndexedDB; object URLs are released when replaced or unmounted.

Optional ZIP and PDF libraries are dynamically imported only when their exports are requested. See [architecture](docs/architecture.md), [image processing](docs/image-processing.md), [local storage](docs/local-storage.md), and [testing](docs/testing.md).

## Browser limitations

Canvas and `createImageBitmap` support are required. Separate downloads may prompt the browser for multiple-download permission. Private browsing or restrictive storage policies can disable IndexedDB. Very large decoded images can exceed device memory even when their compressed file is below the upload limit.
