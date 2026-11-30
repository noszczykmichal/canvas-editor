import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import Modal from "@/components/ui/Modal/Modal";
import CanvasContext from "@/store/context";
import { makeStore } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

// Modal is rendered on its own. The sidebar Reset and "text" buttons it
// returns focus to are stand-ins passed through the context.
const setup = () => {
  const user = userEvent.setup();
  const store = makeStore();
  const dispatchSpy = vi.spyOn(store, "dispatch");
  const resetButtonRef = createRef<HTMLButtonElement>();
  const addTextButtonRef = createRef<HTMLButtonElement>();

  const context = {
    fileInputRef: { current: null },
    canvasContainerRef: { current: null },
    textAreaRef: { current: null },
    textAreaDivCloneRef: { current: null },
    addTextButtonRef,
    addImageButtonRef: { current: null },
    resetButtonRef,
  };

  render(
    <Provider store={store}>
      <CanvasContext.Provider value={context}>
        <button type="button" ref={resetButtonRef}>
          Sidebar reset
        </button>
        <button type="button" ref={addTextButtonRef}>
          text
        </button>
        <Modal />
      </CanvasContext.Provider>
    </Provider>,
  );

  // Opened through the store, as ResetButton does, so the enter transition
  // (which moves focus in) runs.
  const openDialog = () => {
    act(() => {
      store.dispatch(uiSliceActions.setIsModalOpen(true));
    });
    dispatchSpy.mockClear();
    return screen.getByRole("dialog", { name: "Warning" });
  };

  return {
    user,
    store,
    dispatchSpy,
    openDialog,
    sidebarReset: screen.getByRole("button", { name: "Sidebar reset" }),
    textControl: screen.getByRole("button", { name: "text" }),
  };
};

const closeActions = [
  uiSliceActions.setIsBackdropOpen(false),
  uiSliceActions.setIsModalOpen(false),
];

describe("Modal", () => {
  it("renders nothing while closed", () => {
    setup();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens as a modal dialog with focus on Cancel", () => {
    const { openDialog } = setup();

    const dialog = openDialog();

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
  });

  it("unmounts after its exit transition", async () => {
    const { store, openDialog } = setup();
    openDialog();

    act(() => {
      store.dispatch(uiSliceActions.setIsModalOpen(false));
    });

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it.each(["Cancel", "Close"])(
    "closes on %s and returns focus to Reset",
    async (buttonName) => {
      const { user, dispatchSpy, openDialog, sidebarReset } = setup();
      const dialog = openDialog();

      await user.click(
        within(dialog).getByRole("button", { name: buttonName }),
      );

      expect(dispatchSpy.mock.calls.map(([action]) => action)).toEqual(
        closeActions,
      );
      expect(sidebarReset).toHaveFocus();
    },
  );

  it("clears the canvas on Reset and moves focus to the text control", async () => {
    const { user, dispatchSpy, openDialog, textControl } = setup();
    const dialog = openDialog();

    await user.click(within(dialog).getByRole("button", { name: "Reset" }));

    expect(dispatchSpy.mock.calls.map(([action]) => action)).toEqual([
      uiSliceActions.setIsTextFieldAdded(false),
      uiSliceActions.setImageBoxBackground(""),
      uiSliceActions.setBackgroundImage(""),
      ...closeActions,
    ]);
    // Reset is disabled once the canvas is empty, so it can't take focus.
    expect(textControl).toHaveFocus();
  });

  describe("keyboard", () => {
    it("closes on Escape and returns focus to Reset", async () => {
      const { user, dispatchSpy, openDialog, sidebarReset } = setup();
      openDialog();

      await user.keyboard("{Escape}");

      expect(dispatchSpy.mock.calls.map(([action]) => action)).toEqual(
        closeActions,
      );
      expect(sidebarReset).toHaveFocus();
    });

    it("ignores other keys", async () => {
      const { user, dispatchSpy, openDialog } = setup();
      openDialog();

      await user.keyboard("a");

      expect(dispatchSpy).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("ignores Escape while closed", async () => {
      const { user, dispatchSpy } = setup();

      await user.keyboard("{Escape}");

      expect(dispatchSpy).not.toHaveBeenCalled();
    });
  });
});
