import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

import { CanvasContextProvider } from "@/store/context";
import { makeStore } from "@/store/store";
import App from "@/App";

// Adding and deleting a text box spans the sidebar "text" control and the
// canvas, so it is tested through the whole app.
const setup = () => {
  const user = userEvent.setup();
  render(
    <Provider store={makeStore()}>
      <CanvasContextProvider>
        <App />
      </CanvasContextProvider>
    </Provider>,
  );

  return { user, addTextButton: screen.getByRole("button", { name: "text" }) };
};

describe("text box flow", () => {
  it("adds a text box with the text control, which is then disabled", async () => {
    const { user, addTextButton } = setup();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    await user.click(addTextButton);

    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(addTextButton).toBeDisabled();
  });

  it("deletes the text box, re-enabling the text control and focusing it", async () => {
    const { user, addTextButton } = setup();
    await user.click(addTextButton);

    await user.click(screen.getByRole("button", { name: "Delete text box" }));

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(addTextButton).toBeEnabled();
    expect(addTextButton).toHaveFocus();
  });
});
