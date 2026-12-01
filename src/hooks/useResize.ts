import { RefObject } from "react";

import useDrag, { type DragLimits } from "@/hooks/useDrag";
import type { CanvasBoxType } from "@/utils/types";

interface Size {
  width: number;
  height: number;
}

const MIN_WIDTH = 100;
const MIN_HEIGHT = 50;

const INITIAL_SIZE: Record<"image" | "textarea", Size> = {
  image: { width: 100, height: 100 },
  textarea: { width: 320, height: 120 },
};

const resize = (start: Size, dx: number, dy: number): Size => ({
  width: Math.max(MIN_WIDTH, start.width + dx),
  height: Math.max(MIN_HEIGHT, start.height + dy),
});

// Resizing moves only the right and bottom edges, so only those are capped
// by the canvas. Shrinking is limited by MIN_WIDTH and MIN_HEIGHT instead.
const resizeLimits = (gaps: DragLimits): DragLimits => ({
  ...gaps,
  minDx: -Infinity,
  minDy: -Infinity,
});

export default function useResize(
  resizeHandle: RefObject<HTMLButtonElement | null>,
  resizedElementType: CanvasBoxType,
  resizedElementRef: RefObject<HTMLDivElement | null>,
) {
  return useDrag(
    resizeHandle,
    INITIAL_SIZE[resizedElementType],
    resize,
    resizedElementRef,
    resizeLimits,
  );
}
