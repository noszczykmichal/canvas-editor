import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import App from "@/App";

// Adding an image goes through the native file picker, so the store starts
// with one already loaded. Deleting it hands focus to the sidebar "image"
// control, so the flow is tested through the whole app.
const setup = () => {
  const user = userEvent.setup();
  const defaults = makeStore().getState().ui;
  render(
    <Provider
      store={makeStore({
        ui: { ...defaults, imageBoxBackground: "data:image/png;base64,AAAA" },
      })}
    >
      <CanvasContextProvider>
        <App />
      </CanvasContextProvider>
    </Provider>,
  );

  return {
    user,
    addImageButton: screen.getByRole("button", { name: "image" }),
  };
};

describe("image box flow", () => {
  it("disables the image control while an image is on the canvas", () => {
    const { addImageButton } = setup();

    expect(addImageButton).toBeDisabled();
  });

  it("deletes the image box, re-enabling the image control and focusing it", async () => {
    const { user, addImageButton } = setup();

    await user.click(screen.getByRole("button", { name: "Delete image box" }));

    expect(
      screen.queryByRole("button", { name: "Delete image box" }),
    ).not.toBeInTheDocument();
    expect(addImageButton).toBeEnabled();
    expect(addImageButton).toHaveFocus();
  });
});
