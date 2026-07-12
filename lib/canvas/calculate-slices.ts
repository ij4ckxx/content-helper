import type { SliceRect, SplitSettings } from "@/types/image";

function distribute(total: number, count: number) {
  const base = Math.floor(total / count);
  const remainder = total % count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

export function calculateSlices(width: number, height: number, settings: SplitSettings): SliceRect[] {
  const rows = settings.mode === "horizontal" ? settings.count : settings.mode === "grid" ? settings.rows : 1;
  const columns = settings.mode === "vertical" ? settings.count : settings.mode === "grid" ? settings.columns : 1;
  const gapX = settings.gap * Math.max(0, columns - 1);
  const gapY = settings.gap * Math.max(0, rows - 1);
  const widths = distribute(Math.max(columns, width - gapX), columns);
  const heights = distribute(Math.max(rows, height - gapY), rows);
  const slices: SliceRect[] = [];
  let y = 0;
  for (let row = 0; row < rows; row += 1) {
    let x = 0;
    for (let column = 0; column < columns; column += 1) {
      const left = Math.max(0, x - (column ? settings.overlap : 0));
      const top = Math.max(0, y - (row ? settings.overlap : 0));
      const right = Math.min(width, x + widths[column] + (column < columns - 1 ? settings.overlap : 0));
      const bottom = Math.min(height, y + heights[row] + (row < rows - 1 ? settings.overlap : 0));
      slices.push({ x: left, y: top, width: right - left, height: bottom - top, row, column });
      x += widths[column] + settings.gap;
    }
    y += heights[row] + settings.gap;
  }
  return slices;
}
