import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import TextArea from "@/components/Canvas/TextArea/TextArea";
import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

// Swatches live in a "Text color" group and are named by color, e.g. "black".
const queryPalette = () => screen.queryByRole("group", { name: "Text color" });
const swatch = (name: string) =>
  within(screen.getByRole("group", { name: "Text color" })).getByRole(
    "button",
    { name },
  );

// TextArea is rendered on its own, next to an "Outside" button that stands
// in for the rest of the page as a focus and mousedown target.
const setup = () => {
  const user = userEvent.setup();
  const store = makeStore();
  const dispatchSpy = vi.spyOn(store, "dispatch");
  const { unmount } = render(
    <Provider store={store}>
      <CanvasContextProvider>
        <button type="button">Outside</button>
        <TextArea />
      </CanvasContextProvider>
    </Provider>,
  );

  const textArea = screen.getByRole("textbox");

  return {
    user,
    dispatchSpy,
    unmount,
    outside: screen.getByRole("button", { name: "Outside" }),
    textArea,
    wrapper: textArea.closest(".wrapper") as HTMLElement,
    deleteButton: screen.getByRole("button", { name: "Delete text box" }),
    moveButton: screen.getByRole("button", { name: "Move text box" }),
    resizeButton: screen.getByRole("button", { name: "Resize text box" }),
  };
};

// Controls are hidden via the .action-button class (SCSS isn't loaded in
// jsdom, so visibility is checked through the class).
const expectControlsShown = (...buttons: HTMLElement[]) => {
  buttons.forEach((button) =>
    expect(button).toHaveClass("action-button--selected"),
  );
  expect(within(queryPalette()!).getAllByRole("button")).toHaveLength(5);
};

const expectControlsHidden = (...buttons: HTMLElement[]) => {
  buttons.forEach((button) => {
    expect(button).toHaveClass("action-button");
    expect(button).not.toHaveClass("action-button--selected");
  });
  expect(queryPalette()).not.toBeInTheDocument();
};

describe("TextArea", () => {
  it("accepts typed text", async () => {
    const { user, textArea } = setup();

    await user.type(textArea, "Hello poster");

    expect(textArea).toHaveValue("Hello poster");
  });

  it("removes the text box from the store when the delete button is clicked", async () => {
    const { user, dispatchSpy, deleteButton } = setup();

    await user.click(deleteButton);

    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledWith(
      uiSliceActions.setIsTextFieldAdded(false),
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
    it("starts selected, with its controls shown", () => {
      const { textArea, deleteButton, moveButton, resizeButton } = setup();

      expect(textArea).toHaveClass("text-area text-area--selected", {
        exact: true,
      });
      expectControlsShown(deleteButton, moveButton, resizeButton);
    });

    it("is deselected on mousedown elsewhere and selected again on mousedown inside", () => {
      const { outside, textArea, deleteButton, moveButton } = setup();

      fireEvent.mouseDown(outside);

      expect(textArea).toHaveClass("text-area", { exact: true });
      expectControlsHidden(deleteButton, moveButton);

      fireEvent.mouseDown(textArea);

      expect(textArea).toHaveClass("text-area--selected");
      expectControlsShown(deleteButton, moveButton);
    });

    it("shows its controls when the text field gets keyboard focus", () => {
      const { outside, textArea, deleteButton, moveButton, resizeButton } =
        setup();
      fireEvent.mouseDown(outside);
      expectControlsHidden(deleteButton, moveButton, resizeButton);

      // Focus without any mousedown, as when tabbing in.
      act(() => {
        textArea.focus();
      });

      expectControlsShown(deleteButton, moveButton, resizeButton);
    });

    it("keeps its controls while Tab moves from the text field to its buttons", async () => {
      const { user, textArea, deleteButton, moveButton, resizeButton } =
        setup();
      act(() => {
        textArea.focus();
      });

      await user.tab();
      expect(deleteButton).toHaveFocus();
      await user.tab();
      expect(moveButton).toHaveFocus();
      await user.tab();
      expect(resizeButton).toHaveFocus();

      expectControlsShown(deleteButton, moveButton, resizeButton);
    });

    it("hides its controls when focus moves outside the text box", () => {
      const { outside, textArea, deleteButton, moveButton } = setup();
      act(() => {
        textArea.focus();
      });

      act(() => {
        outside.focus();
      });

      expectControlsHidden(deleteButton, moveButton);
    });

    it("keeps its controls when focus goes nowhere (e.g. Safari button click)", () => {
      const { textArea, deleteButton, moveButton } = setup();

      fireEvent.focusOut(textArea, { relatedTarget: null });

      expectControlsShown(deleteButton, moveButton);
    });

    it("removes its window mousedown listener when unmounted", () => {
      const { unmount } = setup();
      const removeSpy = vi.spyOn(window, "removeEventListener");

      unmount();

      expect(removeSpy).toHaveBeenCalledWith("mousedown", expect.any(Function));
      removeSpy.mockRestore();
    });
  });

  describe("color palette", () => {
    it("starts with the default dark color selected", () => {
      const { textArea } = setup();

      expect(textArea).toHaveStyle({ color: "#353535" });
      expect(swatch("black")).toHaveAttribute("aria-pressed", "true");
    });

    it("is a labelled group of swatches named by color", () => {
      setup();

      const names = within(queryPalette()!)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"));

      expect(names).toEqual(["black", "white", "red", "blue", "green"]);
    });

    it("changes the text color and the selected swatch", async () => {
      const { user, dispatchSpy, textArea } = setup();

      await user.click(swatch("red"));

      expect(dispatchSpy).toHaveBeenCalledWith(
        uiSliceActions.setTextColor("#cb0000"),
      );
      expect(textArea).toHaveStyle({ color: "#cb0000" });
      expect(swatch("red")).toHaveAttribute("aria-pressed", "true");
      expect(swatch("black")).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("size", () => {
    it("uses a 32px minimum font size at the default size", () => {
      const { textArea, wrapper } = setup();

      expect(wrapper).toHaveStyle({ width: "320px", height: "120px" });
      expect(textArea).toHaveStyle({ fontSize: "32px" });
    });

    it("grows the box and scales the font when resized", () => {
      const { textArea, wrapper, resizeButton } = setup();
      // jsdom doesn't implement pointer capture.
      resizeButton.setPointerCapture = () => {};

      act(() => {
        fireEvent.pointerDown(resizeButton, { clientX: 0, clientY: 0 });
        fireEvent.pointerMove(resizeButton, { clientX: 80, clientY: 180 });
        fireEvent.pointerUp(resizeButton);
      });

      expect(wrapper).toHaveStyle({ width: "400px", height: "300px" });
      expect(textArea).toHaveStyle({ fontSize: "60px" });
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
    it("describes how to move the text box with the arrow keys", () => {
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

    it("describes how to resize the text box with the arrow keys", () => {
      const { resizeButton } = setup();

      expect(resizeButton).toHaveAccessibleDescription(
        "Use the arrow keys to resize. Hold Shift to resize faster.",
      );
    });

    it("resizes with the arrow keys while the resize button has focus", async () => {
      const { user, wrapper, resizeButton } = setup();
      resizeButton.focus();

      await user.keyboard("{ArrowRight}{Shift>}{ArrowDown}{/Shift}");

      expect(wrapper).toHaveStyle({ width: "321px", height: "130px" });
    });

    it("leaves the box in place when the arrow keys are used in the text field", async () => {
      const { user, wrapper, textArea } = setup();
      await user.click(textArea);

      await user.keyboard("{ArrowRight}{ArrowDown}");

      expect(wrapper).toHaveStyle({ transform: "translate(0px, 0px)" });
    });
  });
});
