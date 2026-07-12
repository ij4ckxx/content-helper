import { describe, expect, it } from "vitest";
import { calculateSlices } from "@/lib/canvas/calculate-slices";
import type { SplitSettings } from "@/types/image";

const base: Omit<SplitSettings, "mode"> = { count: 4, rows: 2, columns: 2, gap: 0, overlap: 0, verticalDividers: [], horizontalDividers: [] };
describe("calculateSlices", () => {
  it("distributes remainder pixels without losing width", () => { const slices=calculateSlices(1001,703,{...base,mode:"vertical"});expect(slices.map(item=>item.width)).toEqual([251,250,250,250]);expect(slices.reduce((sum,item)=>sum+item.width,0)).toBe(1001); });
  it("distributes remainder pixels without losing height", () => { const slices=calculateSlices(1001,703,{...base,mode:"horizontal"});expect(slices.reduce((sum,item)=>sum+item.height,0)).toBe(703);expect(slices.at(-1)!.y+slices.at(-1)!.height).toBe(703); });
  it("covers an unusual grid exactly", () => { const slices=calculateSlices(1001,703,{...base,mode:"grid",rows:3,columns:4});expect(slices).toHaveLength(12);expect(Math.max(...slices.map(item=>item.x+item.width))).toBe(1001);expect(Math.max(...slices.map(item=>item.y+item.height))).toBe(703); });
  it("reserves configured gaps", () => { const slices=calculateSlices(101,50,{...base,mode:"vertical",count:2,gap:5});expect(slices[1].x-slices[0].width).toBe(5);expect(slices.reduce((sum,item)=>sum+item.width,0)+5).toBe(101); });
  it("supports unequal dividers without losing pixels", () => { const slices=calculateSlices(1001,703,{...base,mode:"vertical",count:3,verticalDividers:[.2,.65]});expect(slices.map(item=>item.width)).toEqual([200,451,350]);expect(slices.reduce((sum,item)=>sum+item.width,0)).toBe(1001); });
});
