import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ImageSplitterWorkspace } from "@/features/image-splitter/image-splitter-workspace";
import { useWorkspaceStore } from "@/stores/workspace-store";

describe("ImageSplitterWorkspace advanced controls", () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => useWorkspaceStore.setState({
      crop: { enabled: false, x: 0, y: 0, width: 1, height: 1, aspect: "free", customAspect: 1 },
      mask: { shape: "rectangle", cornerRadius: 48, background: "#ffffff" }, history: [], future: [],
    }));
  });

  it("enables crop editing and commits a circle output shape", async () => {
    const user = userEvent.setup(); render(<ImageSplitterWorkspace />);
    await user.click(screen.getByText("Manual crop", { exact: true }));
    await user.click(screen.getByLabelText("Crop before splitting"));
    expect(useWorkspaceStore.getState().crop.enabled).toBe(true);
    await user.click(screen.getByText("Output shape", { exact: true }));
    await user.click(screen.getByRole("button", { name: /circle/i }));
    expect(useWorkspaceStore.getState().mask.shape).toBe("circle");
  });
});
