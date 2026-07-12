import { describe, expect, it } from "vitest";
import { calculateSlices } from "@/lib/canvas/calculate-slices";
import { makeFilename } from "@/lib/image/processing";
import { orderSliceRects } from "@/lib/image/output-order";
import type { SplitSettings } from "@/types/image";

const grid: SplitSettings = { mode: "grid", count: 4, rows: 2, columns: 3, gap: 0, overlap: 0, verticalDividers: [], horizontalDividers: [] };

describe("filename settings", () => {
  it("supports separators and number padding", () => expect(makeFilename("scene", 3, "image/png", { separator: "_", numberPadding: 2 })).toBe("scene_03.png"));
  it("preserves the required numeric-base concatenation default", () => expect(makeFilename("1", 4, "image/png")).toBe("14.png"));
  it("sanitizes unsafe custom separators", () => expect(makeFilename("scene", 1, "image/webp", { separator: "/", numberPadding: 0 })).toBe("scene-1.webp"));
});

describe("output ordering", () => {
  const rects = calculateSlices(300, 200, grid);
  it("orders a grid by columns", () => expect(orderSliceRects(rects, grid, { reverse: false, gridOrder: "column-major" }).map((rect) => [rect.row, rect.column])).toEqual([[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]]));
  it("orders each row from right to left", () => expect(orderSliceRects(rects, grid, { reverse: false, gridOrder: "row-reverse" }).map((rect) => [rect.row, rect.column])).toEqual([[0,2],[0,1],[0,0],[1,2],[1,1],[1,0]]));
  it("supports bottom-up and complete reversal", () => expect(orderSliceRects(rects, grid, { reverse: true, gridOrder: "bottom-up" }).map((rect) => [rect.row, rect.column])).toEqual([[0,2],[0,1],[0,0],[1,2],[1,1],[1,0]]));
});
