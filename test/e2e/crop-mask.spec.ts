import { expect, test } from "@playwright/test";

test("crops a local image and creates circular split outputs", async ({ page }) => {
  await page.goto("/tools/image-splitter");
  const dataUrl = await page.evaluate(() => { const canvas = document.createElement("canvas"); canvas.width = 32; canvas.height = 16; const context = canvas.getContext("2d")!; context.fillStyle = "#ef5b4c"; context.fillRect(0, 0, 16, 16); context.fillStyle = "#645cff"; context.fillRect(16, 0, 16, 16); return canvas.toDataURL("image/png"); });
  await page.locator('input[type="file"]').first().setInputFiles({ name: "source.png", mimeType: "image/png", buffer: Buffer.from(dataUrl.split(",")[1], "base64") });
  await expect(page.getByAltText("Selected image preview")).toBeVisible();
  await page.getByText("Manual crop", { exact: true }).click();
  await page.getByLabel("Crop before splitting").check();
  await page.getByLabel("Aspect ratio").selectOption("1:1");
  await page.getByRole("button", { name: "Confirm crop" }).click();
  await page.getByText("Output shape", { exact: true }).click();
  await page.getByRole("button", { name: /circle/i }).click();
  await page.getByLabel("Base filename").fill("frame");
  await page.getByRole("button", { name: "Create 2 pieces" }).click();
  await expect(page.getByText("frame1.png")).toBeVisible();
  await expect(page.getByText("frame2.png")).toBeVisible();
  await expect(page.getByText("8 × 8").first()).toBeVisible();
});
