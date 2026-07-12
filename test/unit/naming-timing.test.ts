import { describe, expect, it } from "vitest";
import { makeFilename, sanitizeFilename } from "@/lib/image/processing";
import { calculateImageTimings, distributeTiming } from "@/lib/storyboard/timing";
describe("output naming",()=>{it("appends numbering to a numeric base",()=>{expect([1,2,3,4].map(index=>makeFilename("1",index,"image/png"))).toEqual(["11.png","12.png","13.png","14.png"]);});it("sanitizes unsafe filename characters",()=>expect(sanitizeFilename(' bad:/name* ')).toBe("bad-name-"));});
describe("scene timing",()=>{it("ends exactly at the scene duration",()=>{const timing=distributeTiming(5,3);expect(timing).toEqual([{start:0,end:1.67},{start:1.67,end:3.33},{start:3.33,end:5}]);expect(timing.at(-1)?.end).toBe(5);});});
describe("custom scene timing",()=>{it("uses valid custom durations and preserves the final endpoint",()=>{expect(calculateImageTimings(5,[1,1.5,2.5])).toEqual({customValid:true,timings:[{start:0,end:1},{start:1,end:2.5},{start:2.5,end:5}]});});it("reports incomplete totals and falls back to equal preview timing",()=>{const result=calculateImageTimings(5,[1,null,2]);expect(result.customValid).toBe(false);expect(result.timings.at(-1)?.end).toBe(5);});});
