import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import Canvas from "@/components/Canvas/Canvas";
import { CanvasContextProvider } from "@/store/context";
import { makeStore, type RootState } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

type UiState = RootState["ui"];

const IMAGE = "data:image/png;base64,AAAA";
const file = new File(["abc"], "photo.png", { type: "image/png" });
// What FileReader.readAsDataURL produces for the file above.
const FILE_DATA_URL = "data:image/png;base64,YWJj";

const setup = (ui: Partial<UiState> = {}) => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  const store = makeStore({ ui: { ...defaults, ...ui } });
  const dispatchSpy = vi.spyOn(store, "dispatch");
  render(
    <Provider store={store}>
      <CanvasContextProvider>
        <Canvas />
      </CanvasContextProvider>
    </Provider>,
  );

  return {
    user,
    store,
    dispatchSpy,
    fileInput: screen.getByTestId("file-input") as HTMLInputElement,
  };
};

describe("Canvas", () => {
  describe("rendering", () => {
    it("is empty by default", () => {
      setup();

      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Delete image box" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("img", { name: "Your background" }),
      ).not.toBeInTheDocument();
    });

    it("shows the text box when one is added", () => {
      setup({ isTextFieldAdded: true });

      expect(screen.getByRole("textbox")).toBeInTheDocument();
    });

    it("shows the image box with the image", () => {
      setup({ imageBoxBackground: IMAGE });

      expect(screen.getByRole("img", { name: "Your upload" })).toHaveAttribute(
        "src",
        IMAGE,
      );
    });

    it("shows the background image", () => {
      setup({ backgroundImage: IMAGE });

      expect(screen.getByRole("img", { name: "Your background" })).toHaveStyle({
        backgroundImage: `url(${IMAGE})`,
      });
    });
  });

  describe("file input", () => {
    it("accepts images only", () => {
      const { fileInput } = setup();

      expect(fileInput).toHaveAttribute("accept", "image/*");
    });

    // ControlButton marks which control opened the picker.
    it.each([
      ["imageBox", "imageBoxBackground", "backgroundImage"],
      ["background", "backgroundImage", "imageBoxBackground"],
    ] as const)(
      "sends the picked image for the %s source to %s only",
      async (source, field, otherField) => {
        const { user, store, fileInput } = setup();
        fileInput.setAttribute("data-source", source);

        await user.upload(fileInput, file);

        await waitFor(() =>
          expect(store.getState().ui[field]).toBe(FILE_DATA_URL),
        );
        expect(store.getState().ui[otherField]).toBe("");
      },
    );

    // A bare change event: user.upload also clicks and focuses the input,
    // which would close the backdrop through other paths.
    it("closes the backdrop once a file is picked", () => {
      const { store, fileInput } = setup({ isBackdropOpen: true });
      fileInput.setAttribute("data-source", "imageBox");

      fireEvent.change(fileInput, { target: { files: [file] } });

      expect(store.getState().ui.isBackdropOpen).toBe(false);
    });

    it("dispatches no image when no file was picked", () => {
      const { dispatchSpy, fileInput } = setup();
      fileInput.setAttribute("data-source", "imageBox");

      fireEvent.change(fileInput, { target: { files: [] } });

      expect(dispatchSpy).toHaveBeenCalledTimes(1);
      expect(dispatchSpy).toHaveBeenCalledWith(
        uiSliceActions.setIsBackdropOpen(false),
      );
    });

    it("closes the backdrop when the input loses focus", () => {
      const { store, fileInput } = setup({ isBackdropOpen: true });

      fireEvent.focusOut(fileInput);

      expect(store.getState().ui.isBackdropOpen).toBe(false);
    });
  });
});
