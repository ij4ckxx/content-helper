import type { GridOutputOrder, OutputOrderSettings, SliceRect, SplitSettings } from "@/types/image";

export function orderSliceRects(rects: readonly SliceRect[], split: SplitSettings, settings: OutputOrderSettings) {
  const ordered = [...rects];
  if (split.mode === "grid") {
    const comparisons: Record<GridOutputOrder, (a: SliceRect, b: SliceRect) => number> = {
      "row-major": (a, b) => a.row - b.row || a.column - b.column,
      "column-major": (a, b) => a.column - b.column || a.row - b.row,
      "row-reverse": (a, b) => a.row - b.row || b.column - a.column,
      "bottom-up": (a, b) => b.row - a.row || a.column - b.column,
    };
    ordered.sort(comparisons[settings.gridOrder]);
  }
  if (settings.reverse) ordered.reverse();
  return ordered;
}
