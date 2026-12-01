import type { ReactNode, RefObject } from "react";
import { describe, expect, it } from "vitest";
import { act, fireEvent, renderHook } from "@testing-library/react";

import useMove from "@/hooks/useMove";
import useResize from "@/hooks/useResize";
import CanvasContext from "@/store/context";

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const stubRect = (rect: Rect) => {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => rect as DOMRect;
  return el;
};

// jsdom has no layout, so the rects are stubbed: a 500×600 canvas with its
// top-left corner at (0, 0), and the given box.
const renderOnCanvas = <T,>(
  useHook: (boxRef: RefObject<HTMLDivElement | null>) => T,
  boxRect: Rect,
) => {
  const box = stubRect(boxRect);
  const context = {
    fileInputRef: { current: null },
    canvasContainerRef: {
      current: stubRect({ left: 0, top: 0, right: 500, bottom: 600 }),
    },
    textAreaRef: { current: null },
    textAreaDivCloneRef: { current: null },
    addTextButtonRef: { current: null },
    addImageButtonRef: { current: null },
    resetButtonRef: { current: null },
  };

  return renderHook(() => useHook({ current: box }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <CanvasContext.Provider value={context}>
        {children}
      </CanvasContext.Provider>
    ),
  });
};

const createHandle = () => {
  const handle = document.createElement("button");
  // jsdom doesn't implement pointer capture.
  handle.setPointerCapture = () => {};
  document.body.appendChild(handle);
  return handle;
};

const drag = (handle: Element, from: number[], ...to: number[][]) => {
  act(() => {
    fireEvent.pointerDown(handle, { clientX: from[0], clientY: from[1] });
    to.forEach(([clientX, clientY]) =>
      fireEvent.pointerMove(handle, { clientX, clientY }),
    );
    fireEvent.pointerUp(handle);
  });
};

describe("useMove", () => {
  it("moves by the drag offset and continues from there on the next drag", () => {
    const handle = createHandle();
    const { result } = renderHook(() =>
      useMove({ current: handle }, { current: null }),
    );

    drag(handle, [10, 10], [40, 30]);
    expect(result.current).toEqual({ x: 30, y: 20 });

    drag(handle, [0, 0], [5, -5]);
    expect(result.current).toEqual({ x: 35, y: 15 });
  });

  it("ignores pointer moves after pointerup", () => {
    const handle = createHandle();
    const { result } = renderHook(() =>
      useMove({ current: handle }, { current: null }),
    );

    drag(handle, [10, 10], [40, 30]);
    act(() => {
      fireEvent.pointerMove(handle, { clientX: 200, clientY: 200 });
    });

    expect(result.current).toEqual({ x: 30, y: 20 });
  });

  it("stays at its initial value while the handle isn't rendered", () => {
    const { result } = renderHook(() =>
      useMove({ current: null }, { current: null }),
    );

    expect(result.current).toEqual({ x: 0, y: 0 });
  });

  it("disables browser touch panning on the handle", () => {
    const handle = createHandle();
    renderHook(() => useMove({ current: handle }, { current: null }));

    expect(handle.style.touchAction).toBe("none");
  });

  describe("on the canvas", () => {
    // A 100×100 box with its top-left corner at (100, 200).
    const setupOnCanvas = () => {
      const handle = createHandle();
      const { result } = renderOnCanvas(
        (boxRef) => useMove({ current: handle }, boxRef),
        { left: 100, top: 200, right: 200, bottom: 300 },
      );

      return { handle, result };
    };

    it("moves freely inside the canvas", () => {
      const { handle, result } = setupOnCanvas();

      drag(handle, [0, 0], [50, -50]);

      expect(result.current).toEqual({ x: 50, y: -50 });
    });

    it("stops at the right and bottom edges", () => {
      const { handle, result } = setupOnCanvas();

      drag(handle, [0, 0], [1000, 1000]);

      expect(result.current).toEqual({ x: 300, y: 300 });
    });

    it("stops at the left and top edges", () => {
      const { handle, result } = setupOnCanvas();

      drag(handle, [0, 0], [-1000, -1000]);

      expect(result.current).toEqual({ x: -100, y: -200 });
    });

    it("follows the pointer back in after overshooting an edge", () => {
      const { handle, result } = setupOnCanvas();

      drag(handle, [0, 0], [1000, 0], [20, 0]);

      expect(result.current).toEqual({ x: 20, y: 0 });
    });
  });
});

describe("useResize", () => {
  it("starts at the default size for each element type", () => {
    const handle = createHandle();

    expect(
      renderHook(() =>
        useResize({ current: handle }, "image", { current: null }),
      ).result.current,
    ).toEqual({ width: 100, height: 100 });
    expect(
      renderHook(() =>
        useResize({ current: handle }, "textarea", { current: null }),
      ).result.current,
    ).toEqual({ width: 320, height: 120 });
  });

  it("grows by the drag offset", () => {
    const handle = createHandle();
    const { result } = renderHook(() =>
      useResize({ current: handle }, "textarea", { current: null }),
    );

    drag(handle, [0, 0], [50, 30]);

    expect(result.current).toEqual({ width: 370, height: 150 });
  });

  it("never shrinks below 100x50, measuring from the drag start", () => {
    const handle = createHandle();
    const { result } = renderHook(() =>
      useResize({ current: handle }, "textarea", { current: null }),
    );

    // Overshoot past the minimum, then come back part of the way.
    drag(handle, [0, 0], [-1000, -1000], [-200, -60]);

    expect(result.current).toEqual({ width: 120, height: 60 });
  });

  describe("on the canvas", () => {
    const setupOnCanvas = (boxRect: Rect) => {
      const handle = createHandle();
      const { result } = renderOnCanvas(
        (boxRef) => useResize({ current: handle }, "textarea", boxRef),
        boxRect,
      );

      return { handle, result };
    };

    it("stops growing at the right and bottom edges", () => {
      // A 320×120 box, 100px from the right edge and 280px from the bottom.
      const { handle, result } = setupOnCanvas({
        left: 80,
        top: 200,
        right: 400,
        bottom: 320,
      });

      drag(handle, [0, 0], [1000, 1000]);

      expect(result.current).toEqual({ width: 420, height: 400 });
    });

    // Resizing doesn't move the left and top edges, so touching them must
    // not stop the box from shrinking.
    it("still shrinks a box that touches the left and top edges", () => {
      const { handle, result } = setupOnCanvas({
        left: 0,
        top: 0,
        right: 320,
        bottom: 120,
      });

      drag(handle, [0, 0], [-200, -60]);

      expect(result.current).toEqual({ width: 120, height: 60 });
    });
  });
});
