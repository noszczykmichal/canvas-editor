import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import html2canvas from "html2canvas";

import CanvasControls from "@/components/CanvasControls/CanvasControls";
import CanvasContext from "@/store/context";
import { makeStore, type RootState } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

vi.mock("html2canvas", () => ({ default: vi.fn() }));
const html2canvasMock = vi.mocked(html2canvas);

type UiState = RootState["ui"];

const IMAGE = "data:image/png;base64,AAAA";

// Stand-ins for the canvas elements the export reads through context refs.
// They are created detached, the way Canvas and TextArea would render them.
const createCanvasElements = ({ withTextArea = true } = {}) => {
  const container = document.createElement("div");
  // jsdom has no layout, so the rendered size is faked.
  Object.defineProperty(container, "clientWidth", { value: 432 });
  Object.defineProperty(container, "clientHeight", { value: 540 });

  const textArea = document.createElement("textarea");
  textArea.value = "Hello poster";
  const textAreaClone = document.createElement("div");
  textAreaClone.style.display = "none";

  return {
    container,
    textArea: withTextArea ? textArea : null,
    textAreaClone: withTextArea ? textAreaClone : null,
  };
};

type CanvasElements = ReturnType<typeof createCanvasElements>;

// What the DOM looked like while html2canvas was capturing it.
interface Snapshot {
  width: string;
  height: string;
  textAreaDisplay?: string;
  cloneDisplay?: string;
  cloneText?: string;
}

const setup = ({
  ui = { isTextFieldAdded: true },
  elements = createCanvasElements(),
  withContainer = true,
}: {
  ui?: Partial<UiState>;
  elements?: CanvasElements;
  withContainer?: boolean;
} = {}) => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  const store = makeStore({ ui: { ...defaults, ...ui } });
  const dispatchSpy = vi.spyOn(store, "dispatch");

  const context = {
    fileInputRef: { current: null },
    canvasContainerRef: { current: withContainer ? elements.container : null },
    textAreaRef: { current: elements.textArea },
    textAreaDivCloneRef: { current: elements.textAreaClone },
    addTextButtonRef: { current: null },
    addImageButtonRef: { current: null },
    resetButtonRef: { current: null },
  };

  render(
    <Provider store={store}>
      <CanvasContext.Provider value={context}>
        <CanvasControls />
      </CanvasContext.Provider>
    </Provider>,
  );

  return {
    user,
    store,
    dispatchSpy,
    ...elements,
    exportButton: screen.getByRole("button", { name: "Export to PNG" }),
  };
};

let snapshot: Snapshot | undefined;
let drawImage: ReturnType<typeof vi.fn>;
const capturedCanvas = document.createElement("canvas");
const blob = new Blob(["png"], { type: "image/png" });

beforeEach(() => {
  snapshot = undefined;
  html2canvasMock.mockReset();
  html2canvasMock.mockImplementation(async (element) => {
    snapshot = { width: element.style.width, height: element.style.height };
    return capturedCanvas;
  });

  // jsdom implements neither a 2d context nor toBlob.
  drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (callback) => callback(blob),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
});

// showSaveFilePicker resolves to a handle whose writable receives the PNG.
const mockSaveFilePicker = () => {
  const writable = {
    write: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const showSaveFilePicker = vi.fn().mockResolvedValue({
    createWritable: vi.fn().mockResolvedValue(writable),
  });
  Object.assign(window, { showSaveFilePicker });
  return { showSaveFilePicker, writable };
};

describe("CanvasControls export", () => {
  describe("export button", () => {
    it("is disabled when the canvas is empty", () => {
      const { exportButton } = setup({ ui: {} });

      expect(exportButton).toBeDisabled();
    });

    it.each([
      ["a text box is added", { isTextFieldAdded: true }],
      ["an image box background is set", { imageBoxBackground: IMAGE }],
      ["a background image is set", { backgroundImage: IMAGE }],
    ])("is enabled when %s", (_name, ui) => {
      const { exportButton } = setup({ ui });

      expect(exportButton).toBeEnabled();
    });
  });

  describe("capture", () => {
    it("opens the backdrop while exporting", async () => {
      mockSaveFilePicker();
      const { user, dispatchSpy, exportButton } = setup();

      await user.click(exportButton);

      expect(dispatchSpy).toHaveBeenCalledWith(
        uiSliceActions.setIsBackdropOpen(true),
      );
    });

    it("captures the canvas at twice the scale with a transparent background", async () => {
      mockSaveFilePicker();
      const { user, container, exportButton } = setup();

      await user.click(exportButton);

      expect(html2canvasMock).toHaveBeenCalledWith(container, {
        useCORS: true,
        backgroundColor: null,
        scale: 2,
      });
    });

    it("pins the canvas to its rendered size during capture and releases it after", async () => {
      mockSaveFilePicker();
      const { user, container, exportButton } = setup();

      await user.click(exportButton);

      expect(snapshot).toMatchObject({ width: "432px", height: "540px" });
      expect(container.style.width).toBe("unset");
      expect(container.style.height).toBe("unset");
    });

    it("swaps the text field for a div with the same text during capture and back after", async () => {
      mockSaveFilePicker();
      const { user, textArea, textAreaClone, exportButton } = setup();
      html2canvasMock.mockImplementation(async () => {
        snapshot = {
          width: "",
          height: "",
          textAreaDisplay: textArea!.style.display,
          cloneDisplay: textAreaClone!.style.display,
          cloneText: textAreaClone!.innerText,
        };
        return capturedCanvas;
      });

      await user.click(exportButton);

      expect(snapshot).toMatchObject({
        textAreaDisplay: "none",
        cloneDisplay: "block",
        cloneText: "Hello poster",
      });
      expect(textArea!.style.display).toBe("unset");
      expect(textAreaClone!.style.display).toBe("none");
    });

    it("exports without a text box", async () => {
      mockSaveFilePicker();
      const { user, exportButton } = setup({
        ui: { backgroundImage: IMAGE },
        elements: createCanvasElements({ withTextArea: false }),
      });

      await user.click(exportButton);

      expect(html2canvasMock).toHaveBeenCalledTimes(1);
    });

    it("draws the capture into a 1080×1350 PNG", async () => {
      mockSaveFilePicker();
      const toBlobSpy = vi.mocked(HTMLCanvasElement.prototype.toBlob);
      const { user, exportButton } = setup();

      await user.click(exportButton);

      expect(drawImage).toHaveBeenCalledWith(capturedCanvas, 0, 0, 1080, 1350);
      const finalCanvas = toBlobSpy.mock.contexts[0] as HTMLCanvasElement;
      expect(finalCanvas.width).toBe(1080);
      expect(finalCanvas.height).toBe(1350);
      expect(toBlobSpy).toHaveBeenCalledWith(expect.any(Function), "image/png");
    });
  });

  describe("saving", () => {
    it("saves through the file picker when the browser supports it", async () => {
      const { showSaveFilePicker, writable } = mockSaveFilePicker();
      const { user, exportButton } = setup();

      await user.click(exportButton);

      await waitFor(() => expect(writable.close).toHaveBeenCalled());
      expect(showSaveFilePicker).toHaveBeenCalledWith(
        expect.objectContaining({ suggestedName: "poster.png" }),
      );
      expect(writable.write).toHaveBeenCalledWith(blob);
    });

    it("falls back to a poster.png download link without the file picker", async () => {
      const createObjectURL = vi.fn(() => "blob:poster");
      Object.assign(URL, { createObjectURL });
      const linkClick = vi
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => {});
      const { user, exportButton } = setup();

      await user.click(exportButton);

      await waitFor(() => expect(linkClick).toHaveBeenCalledTimes(1));
      expect(createObjectURL).toHaveBeenCalledWith(blob);
      const link = linkClick.mock.contexts[0] as HTMLAnchorElement;
      expect(link.download).toBe("poster.png");
      expect(link.href).toBe("blob:poster");
    });

    it("closes the backdrop without saving when the PNG can't be encoded", async () => {
      const { showSaveFilePicker } = mockSaveFilePicker();
      vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation(
        (callback) => callback(null),
      );
      const { user, store, exportButton } = setup();

      await user.click(exportButton);

      expect(store.getState().ui.isBackdropOpen).toBe(false);
      expect(showSaveFilePicker).not.toHaveBeenCalled();
    });

    it("closes the backdrop when saving fails, e.g. the picker is cancelled", async () => {
      const { showSaveFilePicker } = mockSaveFilePicker();
      showSaveFilePicker.mockRejectedValue(
        new DOMException("cancelled", "AbortError"),
      );
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const { user, store, exportButton } = setup();

      await user.click(exportButton);

      await waitFor(() => expect(consoleError).toHaveBeenCalled());
      expect(store.getState().ui.isBackdropOpen).toBe(false);
    });
  });

  // The canvas container ref is always attached in the app; without it
  // there is nothing to capture.
  it("does nothing without a canvas to capture", async () => {
    const { user, dispatchSpy, exportButton } = setup({ withContainer: false });

    await user.click(exportButton);

    expect(html2canvasMock).not.toHaveBeenCalled();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  // html2canvas can throw (e.g. a tainted image) and a 2d context may be
  // unavailable. The canvas must not stay pinned with the text field hidden,
  // and the backdrop must close.
  describe("when the capture fails", () => {
    it("restores the canvas and closes the backdrop", async () => {
      html2canvasMock.mockRejectedValue(new Error("capture failed"));
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { user, store, container, textArea, textAreaClone, exportButton } =
        setup();

      await user.click(exportButton);

      await waitFor(() =>
        expect(store.getState().ui.isBackdropOpen).toBe(false),
      );
      expect(container.style.width).toBe("unset");
      expect(container.style.height).toBe("unset");
      expect(textArea!.style.display).toBe("unset");
      expect(textAreaClone!.style.display).toBe("none");
    });

    it("restores the canvas and closes the backdrop without a 2d context", async () => {
      vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const { user, store, container, textArea, exportButton } = setup();

      await user.click(exportButton);

      await waitFor(() => expect(consoleError).toHaveBeenCalled());
      expect(store.getState().ui.isBackdropOpen).toBe(false);
      expect(container.style.width).toBe("unset");
      expect(textArea!.style.display).toBe("unset");
    });
  });
});
