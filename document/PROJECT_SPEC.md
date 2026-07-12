# YouTube Creator Tools — Complete Codex Implementation Specification

## Project Scope

Build a polished, production-quality, responsive **YouTube visual production workspace** using the existing Next.js repository.

The application must implement **Versions 1 through 5**:

1. Core Image Splitter
2. Advanced Split Controls
3. Resize and Social Media Presets
4. Batch Image Processing
5. Project, Scene, and Storyboard Manager

The application must be visually polished, user-friendly, accessible, responsive, performant, modular, and easy to extend with future tools.

Do not build only a demonstration or static UI. Implement the complete working flows described in this document.

---

# 1. Execution Instructions for Codex

Before writing code:

1. Inspect the existing repository.
2. Inspect `package.json`, the lockfile, TypeScript configuration, ESLint configuration, Tailwind configuration, current Next.js version, and existing source structure.
3. Preserve useful existing configuration.
4. Do not replace package versions blindly.
5. Use the package manager associated with the existing lockfile.
6. Do not mix npm, pnpm, Yarn, or Bun lockfiles.
7. When no lockfile exists, use pnpm.
8. Create an implementation plan before changing the architecture.
9. Implement the project phase by phase.
10. Run linting, type checking, tests, and a production build after each major phase.
11. Fix errors before continuing to the next phase.
12. Do not leave placeholder buttons, fake processing, unfinished core flows, or unnecessary `TODO` comments.
13. Do not push to GitHub or rewrite Git history unless explicitly instructed.
14. Do not upload user-selected images to a server.
15. Do not introduce authentication, a database server, or cloud storage for Versions 1–5.
16. Do not stop after producing only an implementation plan. Continue and implement the application.

When a requirement has several valid technical implementations, choose the solution that is:

* Maintainable
* Accessible
* Performant
* Simple to understand
* Compatible with the installed versions
* Easy to extend in later versions

---

# 2. Product Vision

The application is a collection of tools designed primarily for YouTube image and storyboard workflows.

The home page should communicate:

> A private, browser-based workspace for splitting, resizing, organizing, and preparing images for YouTube videos, Shorts, thumbnails, and storyboards.

The application must initially contain the following major tools:

* Image Splitter
* Resize and Presets
* Batch Processor
* Projects
* Storyboard Manager

The image splitter is the first and primary tool.

The user should be able to:

1. Open the application.
2. Select the Image Splitter tool.
3. Select or paste an image from the local computer.
4. Choose how the image should be split.
5. See the result before downloading.
6. Name the output files.
7. Download the split images separately by default.
8. Optionally enable ZIP download.
9. Resize images to common YouTube and social-media dimensions.
10. Process multiple images.
11. Organize images into projects and scenes.
12. Export storyboard information.

---

# 3. Core Technical Stack

Use:

* Next.js App Router
* React
* TypeScript with strict mode
* Tailwind CSS
* Zustand
* GSAP
* `@gsap/react`
* Zod
* Radix UI Primitives
* IndexedDB for local project persistence
* Native Canvas APIs
* Web Workers for expensive processing
* Vitest for unit tests
* React Testing Library for component tests
* Playwright for end-to-end tests

Use browser-native APIs wherever they are sufficient.

Do not add a large dependency when the browser already provides the required capability.

Optional or heavy libraries must be loaded dynamically only when their feature is used.

Examples:

* Load a ZIP library only when ZIP download is enabled.
* Load a PDF generation library only when PDF storyboard export is selected.
* Load heavy processing modules only when the relevant tool is opened.

---

# 4. Server and Client Component Architecture

## 4.1 Server Components by Default

Every `page.tsx` and `layout.tsx` must remain a Server Component unless there is a strong technical reason otherwise.

Do not add `"use client"` to route-level files simply because part of the page is interactive.

Use route-level Server Components for:

* Metadata
* Static page structure
* Navigation shell
* Tool descriptions
* SEO content
* Initial layout
* Server-rendered headings
* Static help content

Example structure:

```tsx
// app/tools/image-splitter/page.tsx
import { ImageSplitterWorkspace } from "@/features/image-splitter";

export default function ImageSplitterPage() {
  return <ImageSplitterWorkspace />;
}
```

The interactive workspace can be a focused Client Component:

```tsx
"use client";

export function ImageSplitterWorkspace() {
  // Browser file access, Canvas, Zustand and GSAP
}
```

## 4.2 Client Components

Use Client Components only where browser interaction is required:

* File selection
* Drag and drop
* Clipboard paste
* Canvas rendering
* Object URLs
* IndexedDB
* Zustand stores
* GSAP animations
* Download generation
* Resizable or draggable dividers
* Live preview
* Browser storage
* Web Worker communication

Keep Client Component boundaries focused and small.

Do not convert an entire route into one large Client Component.

---

# 5. Forms, Server Actions, `useActionState`, and Zod

## 5.1 Server Action Rule

Use Server Actions only for genuine server-side mutations.

Use the following pattern for any server-backed form added now or later:

* Server Action
* `"use server"`
* `useActionState`
* Zod validation inside the Server Action
* Proper pending state
* Field-level validation errors
* Form-level validation errors
* Accessible error announcements
* Revalidation or redirect when required

Create a reusable action result type such as:

```ts
export type ActionState<TFields extends string = string> = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<TFields, string[]>>;
};
```

## 5.2 Client Tool Form Rule

Do not send image-tool settings to Server Actions.

The following must remain client-side:

* Split count
* Grid rows
* Grid columns
* Divider positions
* Output format
* Quality
* Filename
* Starting number
* Resize dimensions
* Crop position
* Background options
* Scene duration
* Local project settings

Validate these settings using shared Zod schemas before processing or saving them.

Use immediate client validation for controls that affect live preview.

Use debounced validation for inputs where appropriate.

## 5.3 Shared Zod Schemas

Create separate schemas for:

* Image file metadata
* Split settings
* Grid settings
* Advanced divider settings
* Output settings
* Filename settings
* Resize settings
* Batch settings
* Project settings
* Scene settings
* Storyboard export settings
* Imported project files

Never trust imported JSON or IndexedDB data without validating it with Zod.

---

# 6. Zustand State-Management Rules

Use Zustand only for state shared across multiple components or tools.

Do not put every input value into one global store.

## Use local React state for:

* Temporary hover state
* Temporary open or closed state
* Input text that is not yet committed
* Local animation state
* A component-only selection
* One-off dialog state

## Use Zustand for:

* Current uploaded image reference
* Shared split settings
* Output settings
* Preview state
* Batch queue
* Processing progress
* Selected project
* Selected scene
* Storyboard ordering
* Undo and redo history
* Shared UI preferences

## Store design

Use focused slices instead of one oversized store:

```text
workspaceSlice
splitSlice
resizeSlice
outputSlice
batchSlice
projectSlice
storyboardSlice
historySlice
uiSlice
```

Use typed actions.

Use Zustand selectors:

```tsx
const splitCount = useWorkspaceStore((state) => state.splitCount);
```

Do not subscribe a component to the complete store.

Use `useShallow` when selecting multiple values that should be shallowly compared.

Do not store the following directly in Zustand:

* Large base64 strings
* Full Canvas elements
* ImageBitmap instances
* Huge Blob arrays
* Every generated image Blob
* Worker instances
* DOM nodes

Store IDs, metadata, lightweight references, and object URLs where appropriate.

Persist large image Blobs in IndexedDB when required by saved projects.

Clean them up when the project or image is deleted.

---

# 7. Folder Structure

Use a scalable feature-based structure similar to the following.

Adjust only when the existing repository has a clearly better convention.

```text
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── loading.tsx
│   ├── error.tsx
│   ├── not-found.tsx
│   │
│   ├── tools/
│   │   ├── image-splitter/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   │
│   │   ├── resize/
│   │   │   └── page.tsx
│   │   │
│   │   └── batch/
│   │       └── page.tsx
│   │
│   └── projects/
│       ├── page.tsx
│       └── [projectId]/
│           └── page.tsx
│
├── features/
│   ├── home/
│   ├── image-upload/
│   ├── image-preview/
│   ├── image-splitter/
│   ├── resize/
│   ├── output/
│   ├── batch-processing/
│   ├── projects/
│   └── storyboard/
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── navigation/
│   ├── feedback/
│   └── shared/
│
├── stores/
│   ├── workspace-store.ts
│   ├── project-store.ts
│   ├── selectors.ts
│   └── slices/
│
├── schemas/
│   ├── image.schema.ts
│   ├── split.schema.ts
│   ├── resize.schema.ts
│   ├── output.schema.ts
│   ├── batch.schema.ts
│   ├── project.schema.ts
│   └── storyboard.schema.ts
│
├── lib/
│   ├── canvas/
│   │   ├── calculate-slices.ts
│   │   ├── split-image.ts
│   │   ├── resize-image.ts
│   │   ├── crop-image.ts
│   │   ├── image-masks.ts
│   │   └── canvas-export.ts
│   │
│   ├── image/
│   │   ├── load-image.ts
│   │   ├── decode-image.ts
│   │   ├── validate-image.ts
│   │   ├── image-metadata.ts
│   │   └── orientation.ts
│   │
│   ├── download/
│   │   ├── download-file.ts
│   │   ├── download-multiple.ts
│   │   ├── create-zip.ts
│   │   └── filename.ts
│   │
│   ├── storage/
│   │   ├── indexed-db.ts
│   │   ├── project-repository.ts
│   │   ├── preference-storage.ts
│   │   └── migrations.ts
│   │
│   ├── storyboard/
│   │   ├── calculate-timings.ts
│   │   ├── export-json.ts
│   │   ├── export-csv.ts
│   │   ├── export-text.ts
│   │   └── export-pdf.ts
│   │
│   ├── validation/
│   ├── performance/
│   └── utils/
│
├── workers/
│   ├── image-processing.worker.ts
│   ├── worker-client.ts
│   └── worker-types.ts
│
├── hooks/
│   ├── use-image-upload.ts
│   ├── use-image-preview.ts
│   ├── use-image-processing.ts
│   ├── use-object-url.ts
│   ├── use-project-autosave.ts
│   ├── use-keyboard-shortcuts.ts
│   └── use-reduced-motion.ts
│
├── constants/
│   ├── image-formats.ts
│   ├── presets.ts
│   ├── limits.ts
│   └── routes.ts
│
├── types/
│   ├── image.ts
│   ├── split.ts
│   ├── resize.ts
│   ├── batch.ts
│   ├── project.ts
│   └── storyboard.ts
│
└── test/
    ├── unit/
    ├── components/
    ├── fixtures/
    └── e2e/
```

## Folder rules

* Do not put business logic in `page.tsx`.
* Do not put Canvas calculations directly inside UI components.
* Do not create a single giant utilities file.
* Do not create a single giant Zustand store.
* Keep feature components close to the feature.
* Keep generic UI components inside `components/ui`.
* Keep pure processing logic independent from React.
* Avoid circular imports.
* Prefer named exports.
* Use the configured `@/*` alias.

---

# 8. UI Design Direction

Create a polished creator-tool interface.

## Visual direction

Use:

* Modern dark-first interface
* Complete light-mode support
* Neutral surfaces
* One restrained red or coral accent inspired by creator tools
* Secondary cyan or violet accent only where useful
* Strong readable typography
* Clear hierarchy
* Soft borders
* Moderate corner radius
* Subtle shadows
* Spacious editing canvas
* Minimal visual noise
* Professional appearance

Do not directly copy YouTube branding.

Do not make the interface look like a generic admin dashboard.

Do not use excessive gradients, glowing effects, or constant motion.

The image preview and editing workspace must receive more visual space than decorative content.

## Theme

Support:

* System theme
* Dark theme
* Light theme

Persist the selected theme locally.

## Reusable components

Create reusable UI components for:

* Button
* Icon button
* Input
* Number input
* Textarea
* Checkbox
* Switch
* Radio group
* Select
* Slider
* Tabs
* Tooltip
* Popover
* Dropdown menu
* Context menu
* Dialog
* Alert dialog
* Sheet or drawer
* Progress bar
* Scroll area
* Toast or notification
* Empty state
* Error state
* Loading state
* File dropzone
* Image card
* Output card
* Scene card
* Project card
* Setting group
* Form field
* Form error
* Segmented control

Use Radix Primitives for suitable interactive foundations.

Style the components with Tailwind so the application has its own consistent visual identity.

---

# 9. Responsive Design Requirements

The entire application must work on desktop, tablet, and mobile.

Do not create a desktop-only interface and merely shrink it.

## Desktop

Use a workspace layout such as:

```text
Left settings panel | Large central preview | Output or details panel
```

Suggested behavior:

* Persistent navigation
* Resizable or sensible-width side panels
* Large image preview
* Sticky download actions
* Keyboard shortcuts
* Tooltips for icon-only controls

## Tablet

Use:

* Collapsible settings panel
* Large preview above or beside controls
* Radix Tabs for settings categories
* Touch-friendly controls
* Bottom or side action area depending on width

## Mobile

Use a stacked workflow:

```text
Header
Image preview
Primary controls
Advanced settings
Output preview
Download actions
```

Use:

* Bottom sheet or drawer for advanced settings
* Sticky bottom action bar where appropriate
* Large touch targets
* No horizontal page overflow
* Scrollable tab lists when needed
* Touch-operable split dividers
* Responsive image previews
* Clear step-by-step grouping

Do not hide essential functionality on mobile.

Advanced features may be placed inside collapsible sections or sheets, but they must remain accessible.

## Breakpoint behavior

Test at minimum:

* 360px mobile
* 390px mobile
* 768px tablet
* 1024px small desktop
* 1280px desktop
* 1440px large desktop

---

# 10. Accessibility Requirements

Implement:

* Semantic HTML
* Keyboard navigation
* Visible focus indicators
* Correct labels
* Correct descriptions
* Accessible dialogs
* Accessible menus
* Keyboard-operable tabs
* Keyboard-operable sliders
* Keyboard-operable draggable controls where practical
* Screen-reader announcements
* Sufficient colour contrast
* Reduced-motion support
* Large enough touch targets
* Correct button types
* Accessible names for icon-only buttons
* `aria-live` announcements for processing status
* Error messages connected to their fields
* Focus management after dialogs and processing errors

For drag-and-drop interactions, always provide a keyboard-accessible alternative.

For scene and image reordering, provide:

* Drag-and-drop controls
* Move up button
* Move down button
* Move to beginning
* Move to end

---

# 11. GSAP Animation Rules

Use GSAP through `@gsap/react`.

Use `useGSAP()` for scoped animations and cleanup.

Use animation for:

* Home-page tool-card entrance
* Upload success
* Dropzone feedback
* Preview changes
* Panel transitions
* Dialog transitions where Radix does not already handle them
* Processing completion
* Scene insertion
* Scene reordering feedback
* Subtle empty-state movement

Do not animate:

* Every button continuously
* Every input update
* Every Zustand state change
* Large layout properties when a cheaper transform is possible
* Canvas processing itself

Prefer:

* `transform`
* `opacity`
* Short durations
* Subtle easing
* Purposeful movement

Respect:

```css
@media (prefers-reduced-motion: reduce) {
  /* Remove or simplify non-essential animation */
}
```

When reduced motion is enabled:

* Skip decorative entrance animations
* Remove large movement
* Use simple opacity changes or no animation
* Preserve functional feedback

---

# 12. Image-Processing Architecture

Keep all image-processing logic outside React components.

The processing engine must support:

* Image decoding
* Orientation normalization
* Source dimension detection
* Aspect-ratio detection
* Crop calculations
* Equal splitting
* Unequal splitting
* Grid calculations
* Resize calculations
* Fit and fill behavior
* Canvas export
* Transparency
* PNG output
* JPEG output
* WebP output
* File naming
* Output metadata
* Batch processing
* Progress reporting
* Cancellation
* Error reporting

## Pixel accuracy

When an image dimension is not evenly divisible by the split count, distribute remainder pixels correctly.

Do not:

* Lose pixels
* Duplicate pixels unintentionally
* Leave one-pixel gaps
* Produce visible seams caused by incorrect rounding

All slices combined must cover the intended source area exactly.

## Main-thread performance

Use a Web Worker for expensive operations, especially:

* Large image splitting
* Multiple-output generation
* Batch resizing
* Format conversion
* Repeated exports

Use `OffscreenCanvas` when supported.

Provide a normal Canvas fallback when it is unavailable.

Keep worker communication strongly typed.

Support cancellation using request IDs or an equivalent cancellation mechanism.

## Preview versus final output

The preview may use a reduced-resolution representation for speed.

The downloaded output must use the selected final dimensions and quality.

Do not use the low-resolution preview as the download source.

---

# 13. Image Memory Management

Implement careful cleanup.

The application must:

* Revoke unused object URLs
* Revoke output preview URLs when regenerated
* Release temporary Canvas references
* Close ImageBitmap instances when no longer needed
* Clear previous Blob references
* Cancel abandoned worker operations
* Remove stale IndexedDB data
* Avoid storing base64 images
* Avoid retaining deleted batch images
* Avoid regenerating every output on every keystroke
* Clean up on route changes and unmount

Do not hold every generated Blob in memory forever.

Generate or persist outputs only when required.

---

# 14. Home Page

Create a polished home page with:

* Product name
* Short product explanation
* Privacy message
* Main tools
* Recent local projects when available
* Quick access to the Image Splitter
* Feature highlights
* Responsive navigation
* Theme control

Suggested tool cards:

1. Image Splitter
2. Resize and Presets
3. Batch Processor
4. Storyboard Projects

The Image Splitter card should navigate to:

```text
/tools/image-splitter
```

Show the privacy statement prominently:

> Your images are processed locally in your browser and are not uploaded to a server.

The home page must be useful without being overly long.

---

# 15. Version 1 — Core Image Splitter

Implement the full basic splitter workflow.

## 15.1 Image input

Support:

* File picker
* Drag and drop
* Clipboard paste using `Ctrl + V` or `Cmd + V`
* Replace image
* Remove image
* Reset all

Accept appropriate browser-decodable image formats, including at minimum:

* PNG
* JPEG
* WebP

Support additional formats only when reliably decodable in the target browser.

Validate:

* File exists
* File type
* File size
* Image decodes successfully
* Width and height are valid
* Image is not empty or corrupted
* Image is within configured safety limits

Show:

* Filename
* File type
* File size
* Width
* Height
* Aspect ratio
* Detected orientation

Detected orientation:

* Landscape
* Portrait
* Square

Never upload the selected image.

## 15.2 Dropzone states

Create states for:

* Empty
* Dragging over
* Invalid file
* Loading image
* Image loaded
* Image load failure
* Unsupported image
* File too large

The dropzone must be keyboard accessible.

## 15.3 Split modes

Support:

* Vertical split
* Horizontal split
* Grid split

Use visual segmented buttons or illustrated selectors.

Do not rely only on text descriptions.

## 15.4 Split count

For vertical and horizontal split modes, support:

* 2
* 3
* 4
* Custom count

Custom count must use validated limits.

For grid mode, support:

* 2 × 2
* 3 × 3
* Custom rows
* Custom columns

Display the total number of generated images.

## 15.5 Image shape and output ratio

Support:

* Keep original ratio
* Landscape
* Portrait
* Square
* Rectangle
* Custom width and height

For Version 1, rectangular output is the default.

The split operation must work for source images of any normal orientation.

Do not assume that only landscape images can be split vertically or only portrait images can be split horizontally.

## 15.6 Live preview

Display:

* Uploaded image
* Split divider lines
* Number labels for each section
* Current zoom percentage
* Source dimensions
* Estimated output dimensions
* Current split direction

When the user changes the split count, update divider lines immediately.

The live preview should not regenerate full downloadable files during every minor control change.

Use lightweight preview calculations.

## 15.7 Preview controls

Support:

* Zoom in
* Zoom out
* Fit to workspace
* Actual-size indicator where practical
* Reset view
* Pan when zoomed

Zooming and panning must not change the final crop or output result.

## 15.8 File naming

Provide fields for:

* Base name
* Starting number
* Separator
* Numbering order
* File extension based on output format

The default naming mode must concatenate the base name and split index.

Example:

```text
Base name: 1
Starting number: 1
Split count: 4
```

Output:

```text
11.png
12.png
13.png
14.png
```

Another example:

```text
Base name: scene
Starting number: 1
Split count: 3
```

Output:

```text
scene1.png
scene2.png
scene3.png
```

Separator options:

* No separator
* Hyphen
* Underscore
* Space
* Custom separator

Examples:

```text
scene1.png
scene-1.png
scene_1.png
scene 1.png
```

Support number padding:

```text
scene01.png
scene02.png
scene03.png
```

Display a live filename preview before download.

Sanitize invalid filename characters.

Prevent empty filenames.

Handle duplicate generated names safely.

## 15.9 Output order

For normal vertical or horizontal splitting, support:

* Normal order
* Reverse order

For grid splitting, support:

* Left to right, then top to bottom
* Top to bottom, then left to right
* Right to left, then top to bottom
* Bottom to top where relevant

Show the numbering order on the image preview.

## 15.10 Output formats

Support:

* PNG
* JPEG
* WebP
* Keep original format when technically supported

For JPEG and WebP, support quality control.

For PNG:

* Preserve transparency
* Do not show a misleading JPEG-style quality slider

When converting transparency to JPEG, require a background option:

* White
* Black
* Custom colour

## 15.11 Download behavior

Default behavior:

```text
Download split images separately
```

Provide:

* Download one output
* Download selected outputs
* Download all outputs separately

Provide the optional checkbox:

```text
☐ Download all images as a ZIP file
```

The checkbox must be unchecked by default.

Do not automatically create a ZIP.

When the checkbox is unchecked:

* Download each image separately.
* Warn that the browser may request permission for multiple downloads.

When the checkbox is checked:

* Dynamically load the ZIP functionality.
* Generate one ZIP.
* Include all selected output images.
* Use a meaningful ZIP filename.

Do not load the ZIP library during the initial page load.

## 15.12 Output preview

Show each generated output as a card with:

* Preview
* Filename
* Width
* Height
* File format
* Estimated or final size
* Download button
* Selection checkbox

Support:

* Select all
* Clear selection
* Download selected

## 15.13 Reset behavior

Provide:

* Replace Image
* Reset Tool

`Replace Image` should:

* Remove the current image
* Keep the existing split and output settings

`Reset Tool` should:

* Remove the image
* Reset split settings
* Reset output settings
* Reset filenames
* Clear generated output
* Return to defaults

Confirm destructive reset when a project contains meaningful unsaved work.

## 15.14 Preference persistence

Save only small preferences to local storage, such as:

* Last split mode
* Last split count
* Last output format
* Last filename separator
* Theme
* Last-used quality

Do not save selected image data in local storage.

---

# 16. Version 2 — Advanced Split Controls

Add advanced control without breaking Version 1.

## 16.1 Adjustable divider lines

Allow users to drag split divider lines.

Support unequal sections.

Example:

```text
Section 1: 20%
Section 2: 50%
Section 3: 30%
```

Display section measurements while dragging.

Allow values to be expressed as:

* Percentage
* Pixels

Divider movement must:

* Be touch-friendly
* Be keyboard operable where practical
* Respect minimum section size
* Prevent crossing adjacent dividers
* Update preview efficiently
* Commit history only when the drag finishes

Do not add an undo entry for every pixel of movement.

## 16.2 Manual section sizes

Allow direct entry of:

* Width for vertical sections
* Height for horizontal sections
* Percentage for each section

Validate that all sections cover the available source area.

Provide an action:

```text
Distribute evenly
```

## 16.3 Grid customization

Support custom:

* Rows
* Columns
* Row heights
* Column widths

Allow:

* Equal cells
* Unequal rows
* Unequal columns

Display the total output count.

## 16.4 Gaps

Provide an optional gap setting.

Default:

```text
Gap: 0px
```

Gap options:

* Pixels
* Background colour
* Transparent where the format permits transparency

Clarify whether the gap is removed from the source area or added to the final output.

Use a consistent and documented behavior.

## 16.5 Overlap

Provide optional overlap between adjacent sections.

Default:

```text
Overlap: 0px
```

The feature is useful for continuous carousel-style images.

Prevent impossible overlap values.

Show overlap visually in the preview.

## 16.6 Manual crop before split

Allow users to crop the source image before splitting.

Support:

* Free crop
* Original ratio
* Landscape ratio
* Portrait ratio
* Square ratio
* Custom ratio
* Reset crop

Crop controls must support:

* Drag
* Resize
* Keyboard adjustment
* Numeric values
* Crop overlay
* Confirm and cancel

The crop must remain non-destructive until processing.

## 16.7 Shape masks

Add output shape options:

* Rectangle
* Square
* Circle
* Rounded rectangle

For circular output:

* Export as transparent PNG or WebP by default.
* When JPEG is selected, require a background colour.

For rounded rectangle:

* Allow corner-radius control.

Keep custom polygon masks outside Versions 1–5 unless the current architecture makes them simple and reliable.

## 16.8 Undo and redo

Support undo and redo for meaningful operations:

* Split count
* Split mode
* Divider positions
* Grid configuration
* Crop
* Gap
* Overlap
* Output shape
* Resize settings
* Scene ordering in Version 5

Do not store:

* Hover states
* Animation states
* Every drag-frame update
* Generated Blobs

Provide:

* Undo button
* Redo button
* Keyboard shortcuts
* Disabled states
* Clear history when a new unrelated image replaces the old one, unless part of a project

## 16.9 Custom presets

Allow users to save named local presets containing:

* Split mode
* Split count
* Grid settings
* Divider positions
* Gap
* Overlap
* Output format
* Filename pattern
* Resize setting when available

Persist custom presets locally.

Allow:

* Create
* Rename
* Apply
* Duplicate
* Delete

Validate imported or stored presets with Zod.

---

# 17. Version 3 — Resize and Social Media Presets

Add resizing while preserving splitting functionality.

## 17.1 Resize toggle

Provide:

```text
Resize before splitting: No
```

The default must be disabled.

When disabled:

* Preserve original source dimensions.

When enabled:

* Let the user select a preset or custom size.

Also support:

```text
Split first, then resize each output
```

Clearly explain the difference between:

* Resize before splitting
* Split first and resize outputs

## 17.2 YouTube presets

Provide at minimum:

* YouTube Thumbnail — 1280 × 720
* YouTube Shorts — 1080 × 1920
* YouTube Square — 1080 × 1080
* YouTube Community Portrait — 1080 × 1350
* YouTube Channel Banner — 2560 × 1440

Keep presets in typed constants rather than hardcoding them in multiple components.

## 17.3 Other social presets

Provide useful presets for:

* Instagram Square
* Instagram Portrait
* Instagram Story
* Facebook Post
* LinkedIn Post
* X Post
* Pinterest Pin

Keep platform presets organized by category.

Allow users to search or filter presets.

## 17.4 Custom resize

Support custom:

* Width
* Height
* Unit in pixels
* Aspect-ratio lock
* Unlock aspect ratio
* Swap width and height

Validate minimum and maximum dimensions.

Display:

* Original size
* Target size
* Scale percentage
* Estimated output size

## 17.5 Resize modes

Support:

* Fit
* Fill
* Crop
* Stretch
* Keep original ratio

Explain each mode using a tooltip or small visual representation.

Do not use Stretch by default.

## 17.6 Position control

For Fill and Crop modes, allow:

* Center
* Top
* Bottom
* Left
* Right
* Top left
* Top right
* Bottom left
* Bottom right
* Custom focal point

Allow the focal point to be moved directly in the preview.

## 17.7 Padding and background

When the source does not match the destination ratio, support:

* Transparent padding
* White background
* Black background
* Custom solid colour
* Blurred image background

For blurred background:

* Use a scaled copy of the source image
* Apply configurable blur
* Add an optional dark overlay
* Keep the main image sharp

## 17.8 Safe-area guides

Display optional guides for:

* YouTube Thumbnail
* YouTube Shorts
* Channel Banner
* Generic title-safe area
* Generic center-safe area

Safe guides must affect preview only.

They must not appear in the downloaded output.

Provide an obvious toggle:

```text
Show safe-area guides
```

## 17.9 Quality and compression

For JPEG and WebP:

* Provide quality slider
* Show estimated output size
* Use sensible defaults
* Warn about very low quality

For PNG:

* Preserve lossless output
* Do not present the same quality behavior as JPEG

Provide optional metadata removal:

```text
Remove image metadata for privacy
```

This can be enabled by default when re-encoding through Canvas.

## 17.10 Comparison preview

Provide:

* Original preview
* Processed preview
* Before and after toggle
* Side-by-side mode on desktop
* Toggle mode on mobile
* Zoom synchronization where practical

---

# 18. Version 4 — Batch Image Processing

Allow multiple images to be processed with shared settings.

## 18.1 Batch upload

Support:

* Select multiple images
* Drag multiple images
* Paste multiple clipboard images when available
* Add more images
* Remove an image
* Clear queue

Validate every image independently.

Show per-file errors without rejecting the entire batch.

## 18.2 Batch list

Display each image with:

* Thumbnail
* Original filename
* Width
* Height
* File size
* Format
* Processing status
* Include or skip toggle
* Remove button
* Individual settings indicator

## 18.3 Reordering

Allow drag-and-drop reordering.

Also provide keyboard-accessible controls:

* Move up
* Move down
* Move to first
* Move to last

The batch order must affect generated filenames and processing order.

## 18.4 Shared settings

Allow one set of shared settings for:

* Split mode
* Split count
* Resize
* Output format
* Quality
* Filename pattern
* Download behavior

Provide:

```text
Apply settings to all images
```

## 18.5 Per-image overrides

Allow an individual image to override:

* Include or skip
* Split count
* Crop
* Resize
* Filename
* Output format where reasonable

Clearly indicate which images use custom overrides.

Provide:

```text
Reset to batch settings
```

## 18.6 Batch naming

Support naming patterns using tokens:

```text
{project}
{source}
{image}
{part}
{index}
{scene}
```

Example:

```text
Project name: story
Input image index: 1
Split count: 3
```

Output:

```text
story11.png
story12.png
story13.png
```

Second input image:

```text
story21.png
story22.png
story23.png
```

Show a live naming preview.

Prevent duplicate names across the full batch.

## 18.7 Progress

Show:

* Overall percentage
* Current image
* Current task
* Completed count
* Failed count
* Skipped count
* Remaining count

Example:

```text
Processing image 4 of 10
Generating part 2 of 3
```

Provide:

* Cancel processing
* Retry failed items
* Continue after recoverable errors
* Clear completed outputs

## 18.8 Worker queue

Use a controlled worker queue.

Do not start unlimited concurrent image-processing tasks.

Choose a safe concurrency value based on browser capability.

Keep the UI responsive.

Cancel queued and active tasks when requested.

## 18.9 Batch downloads

Default:

* Download outputs separately

ZIP remains optional and unchecked.

Provide:

* Download all completed outputs separately
* Download selected outputs
* Download outputs for one source image
* Optional ZIP checkbox
* Retry missing output generation

Warn before triggering a large number of browser downloads.

## 18.10 Batch memory safety

Do not decode every full-resolution image simultaneously.

Use staged processing:

1. Read metadata.
2. Generate small thumbnails.
3. Decode full-resolution image only when processing it.
4. Release temporary resources.
5. Continue to the next queued image.

---

# 19. Version 5 — Projects, Scenes, and Storyboard Manager

Create a local project-management workflow for YouTube image sequences.

## 19.1 Projects

Allow users to create a project with:

* Project name
* Optional description
* Default scene duration
* Default image format
* Default filename pattern
* Created date
* Updated date

Example:

```text
Project name: The Magic Hiccups
```

Display projects as cards showing:

* Project name
* Number of scenes
* Number of images
* Last updated time
* Thumbnail when available
* Open button
* Duplicate button
* Rename button
* Delete button

Deleting a project must require confirmation.

## 19.2 Local storage

Use IndexedDB for:

* Project data
* Scene data
* Image Blobs
* Thumbnail Blobs
* Presets
* Versioned project schema

Use local storage only for small preferences.

Create a versioned persistence structure.

Support future migrations.

Validate all loaded IndexedDB records with Zod.

## 19.3 Autosave

Implement debounced autosave.

Show a save status:

* Saving
* Saved locally
* Unsaved changes
* Save failed

Recover the most recent local state after accidental refresh.

Do not autosave continuously during every drag frame.

Save after the user completes a meaningful operation.

## 19.4 Scene creation

Allow:

* Add scene
* Duplicate scene
* Rename scene
* Delete scene
* Reorder scenes
* Collapse and expand scene
* Move scene up or down

Each scene should contain:

* Scene number
* Scene title
* Duration
* Images
* Visual action
* Dialogue
* Voiceover
* Sound effects
* Music
* Transition
* Notes

Do not require every field.

## 19.5 Scene image naming

Support the default scene-and-image numbering format.

Scene 1 with three images:

```text
11.png
12.png
13.png
```

Scene 2:

```text
21.png
22.png
23.png
```

Scene 10, image 1 must be handled without ambiguity.

Provide optional separators or padded numbering where needed:

```text
1-1.png
01-01.png
scene-01-image-01.png
```

Show a live naming preview.

Allow project-level default naming and scene-level override.

## 19.6 Scene images

Allow users to:

* Upload images into a scene
* Generate images from the splitter directly into a scene
* Move images between scenes
* Duplicate an image reference
* Remove an image
* Reorder images
* Rename images
* Open an image in the splitter
* Open an image in the resize tool

Use local object and IndexedDB references safely.

Do not unnecessarily duplicate large image Blobs.

## 19.7 Scene duration and timing

Allow a scene duration to be entered in seconds.

Example:

```text
Scene duration: 5 seconds
Images in scene: 3
```

Automatically calculate equal image timings:

```text
Image 1: 0.00–1.67 seconds
Image 2: 1.67–3.33 seconds
Image 3: 3.33–5.00 seconds
```

Ensure the final calculated endpoint exactly matches the scene duration.

Avoid visible floating-point mistakes.

Also support custom timing per image.

Validate that custom image durations total the scene duration.

Provide:

```text
Distribute time equally
```

## 19.8 Storyboard view

Create a visual storyboard view showing:

* Scene order
* Scene title
* Scene duration
* Image sequence
* Image filenames
* Timing
* Dialogue or voiceover summary
* Notes indicator

Support:

* Grid view
* List view
* Compact view
* Expanded scene view

On desktop, show multiple scene cards.

On mobile, use a single-column layout.

## 19.9 Project summary

Display:

* Total scenes
* Total images
* Total video duration
* Completed scenes
* Scenes missing images
* Scenes missing duration
* Export readiness

Provide helpful validation before export.

## 19.10 Project import and export

Support exporting project data as:

* JSON
* CSV
* TXT
* PDF

### JSON export

Include:

* Project metadata
* Scene metadata
* Image metadata
* Image order
* Timing
* Naming settings
* Text fields
* Schema version

Do not include huge base64 image data inside the normal JSON export.

Optionally support a complete local backup format separately when practical.

### JSON import

Validate imported JSON using Zod.

Handle:

* Unsupported schema version
* Missing fields
* Invalid scene data
* Invalid timing
* Duplicate IDs
* Corrupted file

Never trust imported data automatically.

### CSV export

Export useful flat rows containing:

* Scene number
* Scene title
* Scene duration
* Image number
* Filename
* Start time
* End time
* Dialogue
* Voiceover
* Sound effects
* Music
* Notes

Escape CSV values correctly.

### Text export

Generate a readable storyboard document grouped by scene.

### PDF export

Create a clean printable storyboard containing:

* Project title
* Scene numbers
* Image thumbnails where practical
* Filenames
* Timings
* Dialogue
* Voiceover
* Notes

Dynamically load PDF generation code only when PDF export is requested.

## 19.11 Project duplication

When duplicating a project:

* Generate new project and scene IDs.
* Preserve the original project.
* Duplicate necessary local image references safely.
* Append “Copy” or a similar readable suffix.
* Avoid accidental shared mutable state.

## 19.12 Recent project recovery

On the home page, show recently opened local projects.

Provide:

* Continue project
* Open projects
* Create new project

When a previous session was interrupted, show:

```text
Recover your last local session
```

---

# 20. Cross-Tool Integration

The Versions 1–5 tools must work together.

Implement actions such as:

* Send split outputs to a project
* Add split outputs to a selected scene
* Open a project image in Image Splitter
* Open a project image in Resize
* Send batch outputs to a project
* Use project naming rules in Batch Processor
* Return to the scene after editing an image

When moving between tools:

* Preserve local project context
* Do not lose unsaved settings
* Do not duplicate large Blobs unnecessarily
* Show confirmation before discarding unsaved work

---

# 21. Validation and Error Handling

Create clear error messages for:

* Unsupported file type
* Corrupted image
* Image too large
* Invalid image dimensions
* Empty filename
* Invalid split count
* Invalid row or column count
* Split count larger than practical dimensions
* Divider positions that create empty sections
* Invalid crop
* Invalid resize size
* Invalid overlap
* Invalid gap
* Duplicate filenames
* Browser blocked multiple downloads
* Canvas export failed
* Worker crashed
* Processing cancelled
* IndexedDB unavailable
* IndexedDB quota exceeded
* Project save failed
* Invalid project import
* Unsupported project version
* PDF export failed
* ZIP export failed

Do not silently fail.

Use:

* Inline errors for field-level issues
* Toasts for transient events
* Alert dialogs for destructive actions
* Full error state for unrecoverable tool failure

Provide actionable recovery steps.

Example:

```text
Your browser blocked multiple downloads. Allow multiple downloads for this site, or enable ZIP download.
```

---

# 22. Sensible Safety Limits

Create configurable constants for:

* Maximum file size
* Maximum image width
* Maximum image height
* Maximum pixel count
* Maximum split count
* Maximum grid rows
* Maximum grid columns
* Maximum batch images
* Maximum active worker jobs
* Maximum project images
* Maximum undo history entries

Do not scatter numerical limits throughout components.

Before processing a very large operation:

* Estimate memory usage.
* Warn the user.
* Allow cancellation.
* Avoid crashing the page.

Do not choose unnecessarily restrictive limits for normal modern images.

---

# 23. Performance Requirements

Implement:

* Server Components for route shells
* Small Client Component boundaries
* Dynamic imports
* Lazy-loaded heavy tools
* Web Workers
* Debounced input updates
* Throttled preview calculations
* `requestAnimationFrame` for drag visuals
* Zustand selectors
* `useShallow`
* Memoized derived data where it provides real benefit
* Object URL cleanup
* Reduced preview resolution
* Full-resolution final export
* Virtualized lists when batch or storyboard lists become large
* Efficient IndexedDB access
* IndexedDB transactions where appropriate

Do not use `React.memo`, `useMemo`, or `useCallback` everywhere without evidence that they are useful.

Do not prematurely optimize trivial components.

Do not update Zustand on every pointer movement when local transient state is sufficient.

## Rendering isolation

Keep the following isolated:

* Canvas preview
* Settings forms
* Output cards
* Processing progress
* Batch list
* Storyboard list

A filename input change should not force the full preview Canvas to re-render unnecessarily.

A progress update should not re-render every settings panel.

## Landing-page goals

Aim for strong Lighthouse scores on the home page:

* Performance
* Accessibility
* Best Practices
* SEO

The heavy image workspace should still load efficiently, but its interactive processing must take priority over chasing an artificial score.

---

# 24. TypeScript and Code Quality

Enable and preserve strict TypeScript behavior.

Rules:

* Avoid `any`.
* Use `unknown` and validate it.
* Type worker messages.
* Type IndexedDB records.
* Type action results.
* Type all Zustand slices.
* Use discriminated unions for processing states.
* Use readonly data where appropriate.
* Avoid unsafe type assertions.
* Add comments only where the logic is not self-explanatory.
* Use meaningful names.
* Keep functions small and focused.
* Avoid deeply nested conditionals.
* Avoid duplicated processing logic.
* Avoid duplicated validation logic.
* Avoid duplicated preset values.

Suggested processing state:

```ts
type ProcessingState =
  | { status: "idle" }
  | { status: "preparing" }
  | { status: "processing"; progress: number; message: string }
  | { status: "completed" }
  | { status: "cancelled" }
  | { status: "error"; error: ProcessingError };
```

Create domain-specific error types.

---

# 25. Testing Requirements

## 25.1 Unit tests

Write unit tests for:

* Equal vertical split calculation
* Equal horizontal split calculation
* Grid split calculation
* Remainder-pixel distribution
* Unequal split percentages
* Pixel-based divider positions
* Gap calculation
* Overlap calculation
* Crop calculation
* Resize Fit
* Resize Fill
* Resize Crop
* Filename generation
* Filename sanitization
* Number padding
* Reverse numbering
* Grid numbering order
* Scene-and-image numbering
* Scene timing calculation
* Equal duration distribution
* Custom timing validation
* Project schema validation
* Imported project validation
* Batch naming
* Duplicate-name detection

Include unusual dimensions such as:

```text
1001 × 703
```

Verify that no pixels are lost during splitting.

## 25.2 Component tests

Test:

* File dropzone
* File validation errors
* Split mode controls
* Split count validation
* Filename preview
* ZIP checkbox default
* Output format controls
* Resize toggle default
* Preset selector
* Batch queue controls
* Project form
* Scene form
* Delete confirmations
* Save status
* Accessible tab behavior
* Keyboard navigation

## 25.3 End-to-end tests

Test complete flows:

### Flow 1

```text
Open home page
→ Open Image Splitter
→ Upload image
→ Split vertically into 4
→ Enter base name 1
→ Verify 11, 12, 13, 14
→ Download outputs separately
```

### Flow 2

```text
Upload image
→ Select grid 2 × 2
→ Change numbering order
→ Verify preview numbering
→ Download selected outputs
```

### Flow 3

```text
Upload image
→ Enable Resize before splitting
→ Select YouTube Shorts
→ Split image
→ Verify output dimensions
```

### Flow 4

```text
Upload several images
→ Apply batch split settings
→ Skip one image
→ Process batch
→ Verify progress and output names
```

### Flow 5

```text
Create project
→ Add two scenes
→ Add images
→ Set scene durations
→ Verify calculated timings
→ Refresh page
→ Verify local recovery
→ Export JSON
```

### Flow 6

```text
Import valid project JSON
→ Verify project restoration
→ Import invalid JSON
→ Verify accessible error message
```

---

# 26. Browser and Device Testing

Test in current versions of:

* Chrome
* Edge
* Firefox
* Safari when available

Test:

* Mouse
* Keyboard
* Touch
* Trackpad
* Reduced motion
* Dark mode
* Light mode
* Narrow screens
* Large screens
* Multiple-download permission behavior
* IndexedDB disabled or unavailable
* Worker fallback
* OffscreenCanvas fallback

Gracefully report unsupported functionality.

Do not crash when an optional browser feature is unavailable.

---

# 27. Privacy and Security

The application must clearly state:

> Images are processed locally in your browser and are not uploaded to a server.

For Versions 1–5:

* Do not upload images.
* Do not create an image-processing API route.
* Do not store images in cloud storage.
* Do not add analytics that captures image names or project content.
* Do not expose local filenames unnecessarily.
* Sanitize generated filenames.
* Validate imported project files.
* Do not execute imported content.
* Do not render imported HTML directly.
* Do not use unsafe `dangerouslySetInnerHTML`.
* Do not trust MIME type alone; confirm that the image can be decoded.
* Do not embed secrets in client code.

If Server Actions are introduced for a genuine server mutation:

* Validate with Zod on the server.
* Treat the action as a public endpoint.
* Perform authorization when authentication exists.
* Do not depend only on disabled buttons for protection.

---

# 28. Loading, Empty, Success, and Error States

Every major feature must have appropriate states.

## Empty states

Examples:

* No image selected
* No outputs generated
* No batch images
* No projects
* No scenes
* No images inside a scene

Each empty state must offer a useful next action.

## Loading states

Use:

* Skeletons for local project loading
* Progress indicators for image processing
* Button pending states
* Disabled duplicate actions
* Clear processing messages

## Success states

Show:

* Image loaded
* Processing complete
* Files prepared
* Project saved
* Export complete
* Preset saved

Do not show excessive success notifications for every minor setting change.

---

# 29. Keyboard Shortcuts

Implement appropriate shortcuts without overriding browser defaults.

Suggested shortcuts:

```text
Ctrl/Cmd + Z       Undo
Ctrl/Cmd + Shift+Z Redo
Ctrl/Cmd + V       Paste image
Delete             Remove selected output or image after confirmation
Escape             Close dialog or cancel active interaction
+                   Zoom in
-                   Zoom out
0                   Fit preview
```

Display shortcuts in tooltips or a keyboard-shortcuts dialog.

Disable shortcuts while the user is typing in an input where necessary.

---

# 30. Documentation

Update `README.md` with:

* Product description
* Current implemented versions
* Technology stack
* Installation
* Development commands
* Testing commands
* Build command
* Folder structure summary
* Privacy architecture
* Image-processing explanation
* Local persistence explanation
* Known browser limitations

Create:

```text
docs/architecture.md
docs/image-processing.md
docs/local-storage.md
docs/testing.md
```

Document:

* Server and Client Component boundaries
* Zustand slice responsibilities
* Web Worker protocol
* IndexedDB schema
* Project schema versioning
* Filename rules
* Split calculation rules
* Browser fallback behavior

---

# 31. Required Scripts

Ensure the project has useful scripts matching the installed tooling.

Examples:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  }
}
```

Do not overwrite useful existing scripts unnecessarily.

Use the syntax appropriate for the installed package versions.

---

# 32. Implementation Phases

Implement in this order.

## Phase 0 — Foundation

* Inspect repository
* Confirm package manager
* Configure folder structure
* Configure design tokens
* Add Radix primitives
* Add Zustand
* Add Zod
* Add GSAP and `@gsap/react`
* Add IndexedDB layer
* Add test tooling
* Create app shell
* Create navigation
* Create theme
* Create reusable UI components
* Create error and loading boundaries

## Phase 1 — Version 1

* Home page
* Image Splitter route
* Upload
* Drag and drop
* Paste
* Image validation
* Image metadata
* Vertical splitting
* Horizontal splitting
* Grid splitting
* Live preview
* Naming
* Output formats
* Output preview
* Separate downloads
* Optional unchecked ZIP checkbox
* Reset and replace behavior
* Preference persistence
* Unit and end-to-end tests

## Phase 2 — Version 2

* Draggable dividers
* Unequal sections
* Manual sizes
* Gaps
* Overlap
* Advanced grid
* Manual crop
* Shape masks
* Undo and redo
* Custom presets
* Tests

## Phase 3 — Version 3

* Resize toggle
* Resize-before-split
* Split-before-resize
* YouTube presets
* Social presets
* Fit, Fill, Crop and Stretch
* Position controls
* Background and padding
* Blurred background
* Safe-area guides
* Compression controls
* Comparison preview
* Tests

## Phase 4 — Version 4

* Multiple upload
* Batch queue
* Reordering
* Shared settings
* Per-image overrides
* Batch naming
* Progress
* Cancellation
* Retry
* Worker queue
* Memory cleanup
* Batch download options
* Tests

## Phase 5 — Version 5

* Local projects
* IndexedDB persistence
* Autosave
* Project recovery
* Scene management
* Scene image management
* Storyboard views
* Scene durations
* Image timing calculation
* Cross-tool integration
* JSON export and import
* CSV export
* Text export
* PDF export
* Recent projects
* Tests

## Phase 6 — Final Integration

* Full responsive pass
* Accessibility pass
* Performance pass
* Cross-browser pass
* Error-state pass
* Memory-leak pass
* Documentation
* Lint
* Type checking
* Unit tests
* Component tests
* End-to-end tests
* Production build

---

# 33. Definition of Done

The project is complete only when:

* All Versions 1–5 are implemented.
* The home page is polished.
* The application is responsive.
* Desktop, tablet, and mobile layouts are usable.
* `page.tsx` files remain Server Components.
* Interactive code is isolated into Client Components.
* Images remain local to the browser.
* Zod validates all meaningful user input.
* Server Actions are not misused for local Canvas controls.
* Any genuine server-backed forms use Server Actions and `useActionState`.
* Zustand uses focused stores and selectors.
* GSAP animations are scoped and cleaned up.
* Reduced motion is supported.
* Radix primitives are used appropriately.
* Image split calculations do not lose pixels.
* Separate downloads are the default.
* ZIP download is optional and unchecked by default.
* Filename input `1` with four outputs produces `11`, `12`, `13`, and `14`.
* Large image processing does not freeze the UI unnecessarily.
* Batch processing supports progress and cancellation.
* Projects persist locally.
* Scenes and storyboards work after page refresh.
* Import validation is secure.
* Export formats work.
* Error messages are useful.
* Keyboard navigation works.
* Lint passes.
* Type checking passes.
* Unit tests pass.
* End-to-end tests pass.
* Production build passes.
* Core flows contain no fake data or placeholder behavior.
* Documentation is updated.

---

# 34. Final Engineering Rules

1. Keep route pages server-side.
2. Keep interactive boundaries focused.
3. Keep image processing in pure utilities and workers.
4. Do not upload images.
5. Do not store large base64 values.
6. Do not use Server Actions for local image controls.
7. Use Server Actions and `useActionState` only for real server mutations.
8. Validate using Zod.
9. Use Radix primitives for accessible interaction foundations.
10. Use Zustand selectors to limit rerenders.
11. Use GSAP purposefully.
12. Respect reduced motion.
13. Support desktop, tablet, and mobile.
14. Keep the editing workspace larger than decorative UI.
15. Preserve original image quality unless the user requests resizing or compression.
16. Clean up object URLs, Blobs, Canvas resources, and workers.
17. Use dynamic imports for optional heavy functionality.
18. Do not create giant components or giant stores.
19. Do not leave the application in a partially implemented state.
20. Complete and verify each phase before proceeding.
