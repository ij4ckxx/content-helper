# Architecture

Next.js App Router pages provide server-rendered metadata and route shells. Interactive browser workspaces are isolated under `features/` and imported by those pages. `components/` holds reusable presentation, `lib/` holds framework-independent processing/storage logic, `schemas/` owns Zod validation, and `stores/` holds only lightweight shared preferences.

The workspace store persists split, resize, and output preferences. Files, bitmaps, canvases, blobs, DOM nodes, and worker instances are intentionally excluded. Feature components keep active files and generated object URLs locally.

ZIP and PDF exports use runtime `import()` calls. This keeps optional heavyweight libraries out of initial interaction paths.
