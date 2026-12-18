import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MobileNavigation } from "@/components/layout/mobile-navigation";

vi.mock("next/navigation", () => ({ usePathname: () => "/tools/image-splitter" }));

describe("MobileNavigation", () => {
  it("opens an accessible menu containing every tool", async () => {
    const user = userEvent.setup(); render(<MobileNavigation />);
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    expect(screen.getByRole("dialog", { name: "Navigation" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Image splitter/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Resize & presets/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Batch processor/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Media downloader/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Projects/ })).toBeVisible();
  });
});
