import { describe, expect, it } from "vitest";
import { calculateCropRect, cropForAspect } from "@/lib/canvas/crop-image";
import { calculateMaskGeometry } from "@/lib/canvas/image-masks";
import { cropSettingsSchema, maskSettingsSchema } from "@/schemas/image";

describe("crop calculations", () => {
  it("converts normalized crop values to safe integer source pixels", () => {
    expect(calculateCropRect(1001, 703, { enabled: true, x: .1, y: .2, width: .5, height: .6, aspect: "free", customAspect: 1 })).toEqual({ x: 100, y: 141, width: 501, height: 422 });
  });
  it("centers a square crop in a landscape source", () => expect(cropForAspect(1920, 1080, 1)).toEqual({ x: .21875, y: 0, width: .5625, height: 1 }));
  it("never lets rounding move a crop outside the image", () => { const crop = calculateCropRect(1001, 703, { enabled: true, x: .999, y: .999, width: .001, height: .001, aspect: "free", customAspect: 1 }); expect(crop.x + crop.width).toBeLessThanOrEqual(1001); expect(crop.y + crop.height).toBeLessThanOrEqual(703); });
});

describe("shape mask geometry", () => {
  it("center-crops a landscape slice for circle output", () => expect(calculateMaskGeometry(800, 500, "circle")).toEqual({ width: 500, height: 500, sourceX: 150, sourceY: 0, sourceWidth: 500, sourceHeight: 500 }));
  it("keeps rounded rectangle dimensions", () => expect(calculateMaskGeometry(800, 500, "rounded")).toEqual({ width: 800, height: 500, sourceX: 0, sourceY: 0, sourceWidth: 800, sourceHeight: 500 }));
  it("rejects crops outside the source and invalid mask colours", () => { expect(cropSettingsSchema.safeParse({ enabled: true, x: .8, y: 0, width: .5, height: 1, aspect: "free", customAspect: 1 }).success).toBe(false); expect(maskSettingsSchema.safeParse({ shape: "circle", cornerRadius: 20, background: "white" }).success).toBe(false); });
});
