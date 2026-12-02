import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import ImageBox from "@/components/Canvas/ImageBox/ImageBox";
import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

const IMAGE = "data:image/png;base64,AAAA";

// ImageBox is rendered on its own with an image already in the store, next
// to an "Outside" button that stands in for the rest of the page.
const setup = () => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  const store = makeStore({ ui: { ...defaults, imageBoxBackground: IMAGE } });
  const dispatchSpy = vi.spyOn(store, "dispatch");
  render(
    <Provider store={store}>
      <CanvasContextProvider>
        <button type="button">Outside</button>
        <ImageBox />
      </CanvasContextProvider>
    </Provider>,
  );

  const deleteButton = screen.getByRole("button", { name: "Delete image box" });

  return {
    user,
    dispatchSpy,
    outside: screen.getByRole("button", { name: "Outside" }),
    wrapper: deleteButton.closest(".wrapper") as HTMLElement,
    deleteButton,
    moveButton: screen.getByRole("button", { name: "Move image box" }),
    resizeButton: screen.getByRole("button", { name: "Resize image box" }),
  };
};

describe("ImageBox", () => {
  it("shows the image from the store with an alt text", () => {
    setup();

    expect(screen.getByRole("img", { name: "Your upload" })).toHaveAttribute(
      "src",
      IMAGE,
    );
  });

  it("removes the image from the store when the delete button is clicked", async () => {
    const { user, dispatchSpy, deleteButton } = setup();

    await user.click(deleteButton);

    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledWith(
      uiSliceActions.setImageBoxBackground(""),
    );
  });

  it("labels its action buttons and hides the icons from screen readers", () => {
    const { deleteButton, moveButton, resizeButton } = setup();

    [deleteButton, moveButton, resizeButton].forEach((button) => {
      expect(button).toHaveAttribute("type", "button");
      expect(button.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    });
  });

  describe("selection", () => {
    it("starts selected and is deselected on mousedown elsewhere", () => {
      const { outside, deleteButton } = setup();
      expect(deleteButton).toHaveClass("action-button--selected");

      fireEvent.mouseDown(outside);

      expect(deleteButton).toHaveClass("action-button");
      expect(deleteButton).not.toHaveClass("action-button--selected");
    });

    // jsdom doesn't load SCSS, so this covers the selection logic only. The
    // buttons must also stay focusable in CSS (no display: none) while hidden.
    it("is selected again when Tab reaches it after being deselected", async () => {
      const { user, outside, deleteButton } = setup();
      await user.click(outside);
      expect(deleteButton).not.toHaveClass("action-button--selected");

      await user.tab();

      expect(deleteButton).toHaveFocus();
      expect(deleteButton).toHaveClass("action-button--selected");
    });
  });

  describe("size", () => {
    it("starts at 100×100", () => {
      const { wrapper } = setup();

      expect(wrapper).toHaveStyle({ width: "100px", height: "100px" });
      expect(screen.getByRole("img", { name: "Your upload" })).toHaveStyle({
        width: "100px",
        height: "100px",
      });
    });

    it("grows the box and the image when resized", () => {
      const { wrapper, resizeButton } = setup();
      // jsdom doesn't implement pointer capture.
      resizeButton.setPointerCapture = () => {};

      act(() => {
        fireEvent.pointerDown(resizeButton, { clientX: 0, clientY: 0 });
        fireEvent.pointerMove(resizeButton, { clientX: 50, clientY: 80 });
        fireEvent.pointerUp(resizeButton);
      });

      expect(wrapper).toHaveStyle({ width: "150px", height: "180px" });
      expect(screen.getByRole("img", { name: "Your upload" })).toHaveStyle({
        width: "150px",
        height: "180px",
      });
    });

    it("moves when dragged by the move button", () => {
      const { wrapper, moveButton } = setup();
      moveButton.setPointerCapture = () => {};

      act(() => {
        fireEvent.pointerDown(moveButton, { clientX: 10, clientY: 10 });
        fireEvent.pointerMove(moveButton, { clientX: 60, clientY: 40 });
        fireEvent.pointerUp(moveButton);
      });

      expect(wrapper).toHaveStyle({ transform: "translate(50px, 30px)" });
    });
  });

  describe("keyboard", () => {
    it("describes how to move the image box with the arrow keys", () => {
      const { moveButton } = setup();

      expect(moveButton).toHaveAccessibleDescription(
        "Use the arrow keys to move. Hold Shift to move faster.",
      );
    });

    it("moves with the arrow keys while the move button has focus", async () => {
      const { user, wrapper, moveButton } = setup();
      moveButton.focus();

      await user.keyboard("{ArrowRight}{ArrowDown}");
      expect(wrapper).toHaveStyle({ transform: "translate(1px, 1px)" });

      await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      expect(wrapper).toHaveStyle({ transform: "translate(-9px, 1px)" });
    });

    it("describes how to resize the image box with the arrow keys", () => {
      const { resizeButton } = setup();

      expect(resizeButton).toHaveAccessibleDescription(
        "Use the arrow keys to resize. Hold Shift to resize faster.",
      );
    });

    it("resizes the box and the image with the arrow keys while the resize button has focus", async () => {
      const { user, wrapper, resizeButton } = setup();
      resizeButton.focus();

      await user.keyboard("{ArrowRight}{Shift>}{ArrowDown}{/Shift}");

      expect(wrapper).toHaveStyle({ width: "101px", height: "110px" });
      expect(screen.getByRole("img", { name: "Your upload" })).toHaveStyle({
        width: "101px",
        height: "110px",
      });
    });
  });
});
