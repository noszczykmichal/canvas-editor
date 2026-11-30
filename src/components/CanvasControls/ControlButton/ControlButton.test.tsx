import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import ControlButton from "@/components/CanvasControls/ControlButton/ControlButton";
import CanvasContext from "@/store/context";
import { makeStore, type RootState } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";
import type { ControlData } from "@/utils/types";

type UiState = RootState["ui"];

const IMAGE = "data:image/png;base64,AAAA";

// ControlButton is rendered on its own. The file input it opens lives in
// Canvas, so a detached one is passed through the context instead.
const setup = (control: ControlData, ui: Partial<UiState> = {}) => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  const store = makeStore({ ui: { ...defaults, ...ui } });
  const dispatchSpy = vi.spyOn(store, "dispatch");

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  const fileInputClick = vi
    .spyOn(fileInput, "click")
    .mockImplementation(() => {});

  const context = {
    fileInputRef: { current: fileInput },
    canvasContainerRef: { current: null },
    textAreaRef: { current: null },
    textAreaDivCloneRef: { current: null },
    addTextButtonRef: { current: null },
    addImageButtonRef: { current: null },
    resetButtonRef: { current: null },
  };

  render(
    <Provider store={store}>
      <CanvasContext.Provider value={context}>
        <ControlButton label={control.label} icon={control.icon} />
      </CanvasContext.Provider>
    </Provider>,
  );

  return {
    user,
    dispatchSpy,
    context,
    fileInput,
    fileInputClick,
    button: screen.getByRole("button", { name: control.label }),
  };
};

const TEXT: ControlData = { label: "text", icon: "textArea" };
const IMAGE_CONTROL: ControlData = { label: "image", icon: "image" };
const BACKGROUND: ControlData = { label: "background", icon: "background" };

describe("ControlButton", () => {
  it("is named by its label and shows a decorative icon", () => {
    const { button } = setup(TEXT);

    expect(button).toHaveAttribute("type", "button");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  describe("text", () => {
    it("adds a text box without opening the file picker", async () => {
      const { user, dispatchSpy, fileInputClick, button } = setup(TEXT);

      await user.click(button);

      expect(dispatchSpy).toHaveBeenCalledTimes(1);
      expect(dispatchSpy).toHaveBeenCalledWith(
        uiSliceActions.setIsTextFieldAdded(true),
      );
      expect(fileInputClick).not.toHaveBeenCalled();
    });

    it("is disabled while a text box is on the canvas", () => {
      const { button } = setup(TEXT, { isTextFieldAdded: true });

      expect(button).toBeDisabled();
    });

    // TextArea focuses it through this ref after being deleted.
    it("is reachable through addTextButtonRef", () => {
      const { context, button } = setup(TEXT);

      expect(context.addTextButtonRef.current).toBe(button);
    });
  });

  describe.each([
    ["image", IMAGE_CONTROL, "imageBox", { imageBoxBackground: IMAGE }],
    ["background", BACKGROUND, "background", { backgroundImage: IMAGE }],
  ])("%s", (_name, control, source, filled) => {
    it(`opens the backdrop and the file picker for the ${source} source`, async () => {
      const { user, dispatchSpy, fileInput, fileInputClick, button } =
        setup(control);

      await user.click(button);

      expect(dispatchSpy).toHaveBeenCalledTimes(1);
      expect(dispatchSpy).toHaveBeenCalledWith(
        uiSliceActions.setIsBackdropOpen(true),
      );
      expect(fileInputClick).toHaveBeenCalledTimes(1);
      // Canvas reads this to decide where the picked image goes.
      expect(fileInput).toHaveAttribute("data-source", source);
    });

    it("is disabled while its image is on the canvas", () => {
      const { button } = setup(control, filled);

      expect(button).toBeDisabled();
    });
  });

  // ImageBox focuses it through this ref after being deleted.
  it("makes the image control reachable through addImageButtonRef", () => {
    const { context, button } = setup(IMAGE_CONTROL);

    expect(context.addImageButtonRef.current).toBe(button);
  });
});
