import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import { CanvasContextProvider } from "@/store/context";
import { makeStore, type RootState } from "@/store/store";
import App from "@/App";

type UiState = RootState["ui"];

const IMAGE = "data:image/png;base64,AAAA";

// The reset flow spans the sidebar, the portalled modal/backdrop and the
// canvas, so it is tested through the whole app, starting with a text box,
// an image and a background on the canvas.
const setup = (ui: Partial<UiState> = {}) => {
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
          ...ui,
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
  const main = screen.getByRole("main");
  const resetButton = within(main).getByRole("button", { name: "Reset" });

  const openDialog = async () => {
    await user.click(resetButton);
    return screen.getByRole("dialog", { name: "Warning" });
  };

  return { user, main, resetButton, openDialog };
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

  describe("focus", () => {
    // jsdom and user-event ignore inert, so the trap itself is checked
    // through the attribute; the browser keeps focus out of <main>.
    it("makes the rest of the page inert while the dialog is open", async () => {
      const { user, main, openDialog } = setup();
      expect(main).not.toHaveAttribute("inert");

      const dialog = await openDialog();
      expect(main).toHaveAttribute("inert");

      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      expect(main).not.toHaveAttribute("inert");
    });

    it("moves focus to Cancel when the dialog opens", async () => {
      const { openDialog } = setup();

      const dialog = await openDialog();

      expect(
        within(dialog).getByRole("button", { name: "Cancel" }),
      ).toHaveFocus();
    });

    it("moves focus to the text control after a confirmed reset", async () => {
      const { user, openDialog } = setup();
      const dialog = await openDialog();

      await user.click(within(dialog).getByRole("button", { name: "Reset" }));

      expect(screen.getByRole("button", { name: "text" })).toHaveFocus();
    });

    it("ignores Escape while the dialog is closed", async () => {
      const { user } = setup();
      const textArea = screen.getByRole("textbox");
      await user.click(textArea);

      await user.keyboard("{Escape}");

      expect(textArea).toHaveFocus();
    });

    // The backdrop also covers the native file picker and save dialog.
    it("leaves focus alone when the backdrop is closed without the dialog", async () => {
      const { user, resetButton } = setup({ isBackdropOpen: true });

      await user.click(screen.getByTestId("backdrop"));

      await expectClosed();
      expect(resetButton).not.toHaveFocus();
    });
  });

  describe("closing without resetting", () => {
    it.each([
      ["Cancel", "Cancel"],
      ["the close button", "Close"],
    ])(
      "closes on %s, keeps the content and returns focus to Reset",
      async (_name, buttonName) => {
        const { user, resetButton, openDialog } = setup();
        const dialog = await openDialog();

        await user.click(
          within(dialog).getByRole("button", { name: buttonName }),
        );

        expect(resetButton).toHaveFocus();
        await expectClosed();
        expectContentKept();
      },
    );

    it("closes on Escape, keeps the content and returns focus to Reset", async () => {
      const { user, resetButton, openDialog } = setup();
      await openDialog();

      await user.keyboard("{Escape}");

      expect(resetButton).toHaveFocus();
      await expectClosed();
      expectContentKept();
    });

    it("closes on a backdrop click, keeps the content and returns focus to Reset", async () => {
      const { user, resetButton, openDialog } = setup();
      await openDialog();

      await user.click(screen.getByTestId("backdrop"));

      expect(resetButton).toHaveFocus();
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
