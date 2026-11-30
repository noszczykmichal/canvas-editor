import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import type { ReactNode } from "react";

import useFocusBack from "@/hooks/useFocusBack";
import { makeStore } from "@/store/store";
import { uiSliceActions } from "@/store/uiSlice";

const setup = () => {
  const store = makeStore();
  const dispatchSpy = vi.spyOn(store, "dispatch");
  const { result } = renderHook(() => useFocusBack(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    ),
  });

  return { store, dispatchSpy, result };
};

// Native file and save dialogs fire no event when cancelled, so the backdrop
// is closed once the window gets focus back.
describe("useFocusBack", () => {
  it("opens the backdrop and closes it when the window regains focus", () => {
    const { store, result } = setup();

    act(() => result.current.addWindowListener());
    expect(store.getState().ui.isBackdropOpen).toBe(true);

    fireEvent.focus(window);
    expect(store.getState().ui.isBackdropOpen).toBe(false);
  });

  it("listens for a single focus only", () => {
    const { dispatchSpy, result } = setup();
    act(() => result.current.addWindowListener());
    fireEvent.focus(window);
    dispatchSpy.mockClear();

    fireEvent.focus(window);

    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it("closes the backdrop and stops listening when called directly", () => {
    const { store, dispatchSpy, result } = setup();
    act(() => result.current.addWindowListener());

    act(() => result.current.handleFocusBack());
    expect(store.getState().ui.isBackdropOpen).toBe(false);
    dispatchSpy.mockClear();

    fireEvent.focus(window);
    expect(dispatchSpy).not.toHaveBeenCalledWith(
      uiSliceActions.setIsBackdropOpen(false),
    );
  });
});
