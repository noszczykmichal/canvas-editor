import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import App from "@/App";

const file = new File(["abc"], "photo.png", { type: "image/png" });
const FILE_DATA_URL = "data:image/png;base64,YWJj";

// Uploading spans the sidebar controls, the hidden file input in Canvas and
// the portalled backdrop, so it is tested through the whole app. jsdom opens
// no native picker on click; the pick is simulated on the file input.
const setup = () => {
  const user = userEvent.setup();
  render(
    <Provider store={makeStore()}>
      <CanvasContextProvider>
        <App />
      </CanvasContextProvider>
    </Provider>,
  );

  return {
    user,
    fileInput: screen.getByTestId("file-input") as HTMLInputElement,
    imageButton: screen.getByRole("button", { name: "image" }),
    backgroundButton: screen.getByRole("button", { name: "background" }),
  };
};

const expectBackdropClosed = async () => {
  await waitFor(() =>
    expect(screen.queryByTestId("backdrop")).not.toBeInTheDocument(),
  );
};

describe("upload flow", () => {
  it("adds an image box from the image control", async () => {
    const { user, fileInput, imageButton } = setup();

    await user.click(imageButton);
    expect(screen.getByTestId("backdrop")).toBeInTheDocument();
    await user.upload(fileInput, file);

    // The image box's <img alt=""> has the presentation role.
    expect(await screen.findByRole("presentation")).toHaveAttribute(
      "src",
      FILE_DATA_URL,
    );
    expect(imageButton).toBeDisabled();
    expect(screen.queryByTestId("custom-background")).not.toBeInTheDocument();
    await expectBackdropClosed();
  });

  it("sets the background from the background control", async () => {
    const { user, fileInput, backgroundButton } = setup();

    await user.click(backgroundButton);
    await user.upload(fileInput, file);

    expect(await screen.findByTestId("custom-background")).toHaveStyle({
      backgroundImage: `url(${FILE_DATA_URL})`,
    });
    expect(backgroundButton).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Delete image box" }),
    ).not.toBeInTheDocument();
    await expectBackdropClosed();
  });

  it("enables reset and export once an image is added", async () => {
    const { user, fileInput, imageButton } = setup();
    const resetButton = screen.getByRole("button", { name: "Reset" });
    const exportButton = screen.getByRole("button", { name: "Export to PNG" });
    expect(resetButton).toBeDisabled();
    expect(exportButton).toBeDisabled();

    await user.click(imageButton);
    await user.upload(fileInput, file);

    await waitFor(() => expect(resetButton).toBeEnabled());
    expect(exportButton).toBeEnabled();
  });

  // Cancelling the native picker fires no event; the window regaining focus
  // is the only sign.
  it("closes the backdrop and adds nothing when the picker is cancelled", async () => {
    const { user, imageButton } = setup();

    await user.click(imageButton);
    expect(screen.getByTestId("backdrop")).toBeInTheDocument();

    fireEvent.focus(window);

    await expectBackdropClosed();
    expect(
      screen.queryByRole("button", { name: "Delete image box" }),
    ).not.toBeInTheDocument();
    expect(imageButton).toBeEnabled();
  });
});
