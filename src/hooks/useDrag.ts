import { RefObject, useEffect, useRef, useState } from "react";

/** How far the pointer offset may go, in px, during one drag. */
export interface DragLimits {
  minDx: number;
  maxDx: number;
  minDy: number;
  maxDy: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Tracks a value that changes while `handle` is dragged. Pointer events cover
 * mouse, touch and pen. `compute` gets the value at drag start plus the
 * pointer offset since then. The optional `getLimits` is called when a drag
 * starts; its result caps that offset, and `null` leaves it uncapped. Both
 * must be stable (module-level or memoized).
 */
const useDrag = <T>(
  handle: RefObject<Element | null>,
  initialValue: T,
  compute: (start: T, dx: number, dy: number) => T,
  getLimits?: () => DragLimits | null,
) => {
  const [value, setValue] = useState(initialValue);
  const valueRef = useRef(initialValue);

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
      const limits = getLimits?.();

      const onPointerMove = (move: PointerEvent) => {
        let dx = move.clientX - down.clientX;
        let dy = move.clientY - down.clientY;
        if (limits) {
          dx = clamp(dx, limits.minDx, limits.maxDx);
          dy = clamp(dy, limits.minDy, limits.maxDy);
        }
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

  return value;
};

export default useDrag;
