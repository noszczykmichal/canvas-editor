import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import html2canvas from "html2canvas";

import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import App from "@/App";

vi.mock("html2canvas", () => ({ default: vi.fn() }));

const blob = new Blob(["png"], { type: "image/png" });

beforeEach(() => {
  vi.mocked(html2canvas).mockResolvedValue(document.createElement("canvas"));
  // jsdom implements neither a 2d context nor toBlob.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (callback) => callback(blob),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
});

// Exporting spans the sidebar, the canvas it captures and the portalled
// backdrop, so it is tested through the whole app.
const setup = () => {
  const user = userEvent.setup();
  const writable = {
    write: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  Object.assign(window, {
    showSaveFilePicker: vi.fn().mockResolvedValue({
      createWritable: vi.fn().mockResolvedValue(writable),
    }),
  });

  render(
    <Provider store={makeStore()}>
      <CanvasContextProvider>
        <App />
      </CanvasContextProvider>
    </Provider>,
  );

  return {
    user,
    writable,
    exportButton: screen.getByRole("button", { name: "Export to PNG" }),
  };
};

describe("export flow", () => {
  it("is only possible once there is something on the canvas", async () => {
    const { user, exportButton } = setup();
    expect(exportButton).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "text" }));

    expect(exportButton).toBeEnabled();
  });

  it("saves the poster and gives the text field back afterwards", async () => {
    const { user, writable, exportButton } = setup();
    await user.click(screen.getByRole("button", { name: "text" }));
    await user.type(screen.getByRole("textbox"), "Hello poster");

    await user.click(exportButton);

    await waitFor(() => expect(writable.write).toHaveBeenCalledWith(blob));
    const textArea = screen.getByRole("textbox");
    expect(textArea).toBeVisible();
    expect(textArea).toHaveValue("Hello poster");
  });

  // There is no event for the native save dialog closing, so the backdrop
  // waits for the window to regain focus.
  it("shows the backdrop until the window regains focus", async () => {
    const { user, writable, exportButton } = setup();
    await user.click(screen.getByRole("button", { name: "text" }));

    await user.click(exportButton);
    await waitFor(() => expect(writable.close).toHaveBeenCalled());

    expect(screen.getByTestId("backdrop")).toBeInTheDocument();

    fireEvent.focus(window);

    await waitFor(() =>
      expect(screen.queryByTestId("backdrop")).not.toBeInTheDocument(),
    );
  });
});
