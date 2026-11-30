import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import Backdrop from "@/components/ui/Backdrop/Backdrop";
import CanvasContext from "@/store/context";
import { makeStore, type RootState } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

type UiState = RootState["ui"];

// Backdrop is rendered on its own. The sidebar Reset button it returns focus
// to is a stand-in passed through the context.
const setup = (ui: Partial<UiState> = {}) => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  const store = makeStore({ ui: { ...defaults, ...ui } });
  const dispatchSpy = vi.spyOn(store, "dispatch");
  const resetButtonRef = createRef<HTMLButtonElement>();

  const context = {
    fileInputRef: { current: null },
    canvasContainerRef: { current: null },
    textAreaRef: { current: null },
    textAreaDivCloneRef: { current: null },
    addTextButtonRef: { current: null },
    addImageButtonRef: { current: null },
    resetButtonRef,
  };

  render(
    <Provider store={store}>
      <CanvasContext.Provider value={context}>
        <button type="button" ref={resetButtonRef}>
          Sidebar reset
        </button>
        <Backdrop />
      </CanvasContext.Provider>
    </Provider>,
  );

  return {
    user,
    store,
    dispatchSpy,
    sidebarReset: screen.getByRole("button", { name: "Sidebar reset" }),
  };
};

const closeActions = [
  uiSliceActions.setIsBackdropOpen(false),
  uiSliceActions.setIsModalOpen(false),
];

describe("Backdrop", () => {
  it("renders nothing while closed", () => {
    setup();

    expect(screen.queryByTestId("backdrop")).not.toBeInTheDocument();
  });

  it("shows while open and unmounts after its exit transition", async () => {
    const { store } = setup({ isBackdropOpen: true });
    expect(screen.getByTestId("backdrop")).toBeInTheDocument();

    act(() => {
      store.dispatch(uiSliceActions.setIsBackdropOpen(false));
    });

    await waitFor(() =>
      expect(screen.queryByTestId("backdrop")).not.toBeInTheDocument(),
    );
  });

  it("closes itself and the reset dialog when clicked", async () => {
    const { user, dispatchSpy } = setup({
      isBackdropOpen: true,
      isModalOpen: true,
    });

    await user.click(screen.getByTestId("backdrop"));

    expect(dispatchSpy.mock.calls.map(([action]) => action)).toEqual(
      closeActions,
    );
  });

  it("returns focus to Reset when the click closed the reset dialog", async () => {
    const { user, sidebarReset } = setup({
      isBackdropOpen: true,
      isModalOpen: true,
    });

    await user.click(screen.getByTestId("backdrop"));

    expect(sidebarReset).toHaveFocus();
  });

  // Without the dialog, the backdrop covers the native file picker or save
  // dialog, and focus belongs to whatever opened it.
  it("leaves focus alone when no dialog was open", async () => {
    const { user, sidebarReset } = setup({ isBackdropOpen: true });

    await user.click(screen.getByTestId("backdrop"));

    expect(sidebarReset).not.toHaveFocus();
  });
});
