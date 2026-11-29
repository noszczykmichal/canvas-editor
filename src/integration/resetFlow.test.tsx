import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import App from "@/App";

const IMAGE = "data:image/png;base64,AAAA";

// The reset flow spans the sidebar, the portalled modal/backdrop and the
// canvas, so it is tested through the whole app, starting with a text box,
// an image and a background on the canvas.
const setup = () => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  render(
    <Provider
      store={makeStore({
        ui: {
          ...defaults,
          isTextFieldAdded: true,
          imageBoxBackground: IMAGE,
          backgroundImage: IMAGE,
        },
      })}
    >
      <CanvasContextProvider>
        <App />
      </CanvasContextProvider>
    </Provider>,
  );

  // The modal has its own "Reset" button, so the sidebar one is looked up
  // inside <main> (the modal is portalled outside it).
  const resetButton = within(screen.getByRole("main")).getByRole("button", {
    name: "Reset",
  });

  const openDialog = async () => {
    await user.click(resetButton);
    return screen.getByRole("dialog", { name: "Warning" });
  };

  return { user, resetButton, openDialog };
};

// The dialog and backdrop unmount after a 300ms exit transition.
const expectClosed = async () => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByTestId("backdrop")).not.toBeInTheDocument();
  });
};

const expectContentKept = () => {
  expect(screen.getByRole("textbox")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Delete image box" }),
  ).toBeInTheDocument();
  // Each control stays disabled while its element is on the canvas.
  expect(screen.getByRole("button", { name: "text" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "image" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "background" })).toBeDisabled();
};

describe("reset flow", () => {
  it("opens the warning dialog over the backdrop", async () => {
    const { openDialog } = setup();

    const dialog = await openDialog();

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      within(dialog).getByText(/you’re about to reset whole process/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("backdrop")).toBeInTheDocument();
  });

  describe("closing without resetting", () => {
    it("closes on Cancel and keeps the content", async () => {
      const { user, openDialog } = setup();
      const dialog = await openDialog();

      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

      await expectClosed();
      expectContentKept();
    });

    it("closes on the close button and keeps the content", async () => {
      const { user, openDialog } = setup();
      const dialog = await openDialog();

      await user.click(within(dialog).getByRole("button", { name: "Close" }));

      await expectClosed();
      expectContentKept();
    });

    it("closes on a backdrop click and keeps the content", async () => {
      const { user, openDialog } = setup();
      await openDialog();

      await user.click(screen.getByTestId("backdrop"));

      await expectClosed();
      expectContentKept();
    });
  });

  it("clears the canvas when the reset is confirmed", async () => {
    const { user, resetButton, openDialog } = setup();
    const dialog = await openDialog();

    await user.click(within(dialog).getByRole("button", { name: "Reset" }));

    await expectClosed();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Delete image box" }),
    ).not.toBeInTheDocument();
    // With nothing left on the canvas every control is enabled again, and
    // there is nothing to reset.
    expect(screen.getByRole("button", { name: "text" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "image" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "background" })).toBeEnabled();
    expect(resetButton).toBeDisabled();
  });
});
