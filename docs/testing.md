# Testing

Vitest covers pixel distribution, unusual source dimensions, unequal dividers, crop clamping and aspect ratios, mask geometry, grid output ordering, reverse order, filename separators and padding, gaps, filename sanitization and numeric-base numbering, scene timing endpoints, and project import validation. Playwright is configured for desktop Chromium and a 390px-class mobile viewport, including a browser-generated image flow for crop and circular-mask output.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` before release. End-to-end tests start the local Next.js development server automatically.
