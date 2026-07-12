import { expect, test } from "@playwright/test";
test("opens the image splitter from home",async({page})=>{await page.goto("/");await page.getByRole("link",{name:/start splitting/i}).click();await expect(page.getByRole("heading",{name:/cut one frame/i})).toBeVisible();await expect(page.getByText(/nothing leaves your browser/i)).toBeVisible();});
