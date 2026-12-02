import {
  type KeyboardEvent,
  RefObject,
  useEffect,
  useRef,
  useState,
  useCallback,
  useContext,
} from "react";

import CanvasContext from "@/store/context";

/** How far the pointer offset may go, in px, during one drag. */
export interface DragLimits {
  minDx: number;
  maxDx: number;
  minDy: number;
  maxDy: number;
}

// Used when there's nothing to measure (no canvas or box rendered).
const NO_LIMITS: DragLimits = {
  minDx: -Infinity,
  maxDx: Infinity,
  minDy: -Infinity,
  maxDy: Infinity,
};

const sameLimits = (gaps: DragLimits) => gaps;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Arrow key → direction of a one-step offset.
const ARROW_DIRECTIONS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const STEP = 1;
const SHIFT_STEP = 10;

/**
 * Tracks a value that changes while `handle` is dragged. Pointer events cover
 * mouse, touch and pen. `compute` gets the value at drag start plus the
 * pointer offset since then, capped so that `boxRef` stays inside the canvas.
 * `toLimits` turns the gaps between the box and canvas edges into those caps;
 * the default suits a drag that moves every edge. `compute` and `toLimits`
 * must be stable (e.g. module-level).
 *
 * The returned `onKeyDown` is the keyboard alternative for the handle: each
 * arrow key press is a 1px drag (10px with Shift), within the same caps.
 */
const useDrag = <T>(
  handle: RefObject<Element | null>,
  initialValue: T,
  compute: (start: T, dx: number, dy: number) => T,
  boxRef: RefObject<HTMLElement | null>,
  toLimits: (gaps: DragLimits) => DragLimits = sameLimits,
) => {
  const [value, setValue] = useState(initialValue);
  const valueRef = useRef(initialValue);

  const { canvasContainerRef } = useContext(CanvasContext);

  // Each gap is between a box edge and the matching canvas edge. Both rects
  // are in viewport pixels, so the gaps are pointer offsets.
  const getLimits = useCallback((): DragLimits => {
    const canvas = canvasContainerRef.current?.getBoundingClientRect();
    const rect = boxRef.current?.getBoundingClientRect();
    if (!canvas || !rect) {
      return NO_LIMITS;
    }

    return toLimits({
      minDx: canvas.left - rect.left,
      maxDx: canvas.right - rect.right,
      minDy: canvas.top - rect.top,
      maxDy: canvas.bottom - rect.bottom,
    });
  }, [canvasContainerRef, boxRef, toLimits]);

  useEffect(() => {
    const el = handle.current as HTMLElement | null;
    if (!el) {
      return undefined;
    }

    // Without this, touch drags scroll the page and fire pointercancel.
    el.style.setProperty("touch-action", "none");

    const onPointerDown = (down: PointerEvent) => {
      down.preventDefault();
      el.setPointerCapture(down.pointerId);
      const start = valueRef.current;
      // Measured once: nothing else on the canvas moves during a drag.
      const limits = getLimits();

      const onPointerMove = (move: PointerEvent) => {
        const dx = clamp(
          move.clientX - down.clientX,
          limits.minDx,
          limits.maxDx,
        );
        const dy = clamp(
          move.clientY - down.clientY,
          limits.minDy,
          limits.maxDy,
        );
        valueRef.current = compute(start, dx, dy);
        setValue(valueRef.current);
      };

      const onPointerUp = () => {
        el.removeEventListener("pointermove", onPointerMove);
        el.removeEventListener("pointerup", onPointerUp);
        el.removeEventListener("pointercancel", onPointerUp);
      };

      el.addEventListener("pointermove", onPointerMove);
      el.addEventListener("pointerup", onPointerUp);
      el.addEventListener("pointercancel", onPointerUp);
    };

    el.addEventListener("pointerdown", onPointerDown);
    return () => el.removeEventListener("pointerdown", onPointerDown);
  }, [handle, compute, getLimits]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const direction = ARROW_DIRECTIONS[event.key];
    if (!direction) {
      return;
    }
    // Arrow keys would otherwise scroll the page.
    event.preventDefault();

    const step = event.shiftKey ? SHIFT_STEP : STEP;
    const limits = getLimits();
    valueRef.current = compute(
      valueRef.current,
      clamp(direction[0] * step, limits.minDx, limits.maxDx),
      clamp(direction[1] * step, limits.minDy, limits.maxDy),
    );
    setValue(valueRef.current);
  };

  return { value, onKeyDown };
};

export default useDrag;
