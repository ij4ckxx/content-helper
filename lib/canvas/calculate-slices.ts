import type { SliceRect, SplitSettings } from "@/types/image";

function distribute(total: number, count: number) {
  const base = Math.floor(total / count);
  const remainder = total % count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

export function equalDividers(count: number) {
  return Array.from({ length: Math.max(0, count - 1) }, (_, index) => (index + 1) / count);
}

function sizesFromDividers(total: number, count: number, dividers: readonly number[]) {
  const valid = dividers.length === count - 1 && dividers.every((value, index) => value > 0 && value < 1 && (index === 0 || value > dividers[index - 1]));
  if (!valid) return distribute(total, count);
  const points = [0, ...dividers, 1].map((value) => Math.round(total * value));
  return points.slice(1).map((point, index) => point - points[index]);
}

export function calculateSlices(width: number, height: number, settings: SplitSettings): SliceRect[] {
  const rows = settings.mode === "horizontal" ? settings.count : settings.mode === "grid" ? settings.rows : 1;
  const columns = settings.mode === "vertical" ? settings.count : settings.mode === "grid" ? settings.columns : 1;
  const gapX = settings.gap * Math.max(0, columns - 1);
  const gapY = settings.gap * Math.max(0, rows - 1);
  const widths = sizesFromDividers(Math.max(columns, width - gapX), columns, settings.verticalDividers);
  const heights = sizesFromDividers(Math.max(rows, height - gapY), rows, settings.horizontalDividers);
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
