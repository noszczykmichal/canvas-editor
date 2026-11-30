import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import ResetButton from "@/components/CanvasControls/ResetButton/ResetButton";
import { makeStore, type RootState } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

type UiState = RootState["ui"];

const IMAGE = "data:image/png;base64,AAAA";

const setup = (ui: Partial<UiState> = {}) => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  const store = makeStore({ ui: { ...defaults, ...ui } });
  const dispatchSpy = vi.spyOn(store, "dispatch");
  render(
    <Provider store={store}>
      <ResetButton />
    </Provider>,
  );

  return {
    user,
    dispatchSpy,
    resetButton: screen.getByRole("button", { name: "Reset" }),
  };
};

describe("ResetButton", () => {
  it("is disabled when the canvas is empty", () => {
    const { resetButton } = setup();

    expect(resetButton).toBeDisabled();
  });

  it.each([
    ["a text box is added", { isTextFieldAdded: true }],
    ["an image box background is set", { imageBoxBackground: IMAGE }],
    ["a background image is set", { backgroundImage: IMAGE }],
  ])("is enabled when %s", (_name, ui) => {
    const { resetButton } = setup(ui);

    expect(resetButton).toBeEnabled();
  });

  it("opens the backdrop and the confirmation modal when clicked", async () => {
    const { user, dispatchSpy, resetButton } = setup({
      isTextFieldAdded: true,
    });

    await user.click(resetButton);

    expect(dispatchSpy).toHaveBeenCalledTimes(2);
    expect(dispatchSpy).toHaveBeenCalledWith(
      uiSliceActions.setIsBackdropOpen(true),
    );
    expect(dispatchSpy).toHaveBeenCalledWith(
      uiSliceActions.setIsModalOpen(true),
    );
  });

  it("dispatches nothing when clicked while disabled", async () => {
    const { user, dispatchSpy, resetButton } = setup();

    await user.click(resetButton);

    expect(dispatchSpy).not.toHaveBeenCalled();
  });
});
