import { RefObject, useCallback, useContext } from "react";

import useDrag from "@/hooks/useDrag";
import CanvasContext from "@/store/context";

interface Position {
  x: number;
  y: number;
}

const move = (start: Position, dx: number, dy: number): Position => ({
  x: start.x + dx,
  y: start.y + dy,
});

export default function useMove(
  moveHandle: RefObject<HTMLButtonElement | null>,
  boxRef: RefObject<HTMLElement | null>,
) {
  const { canvasContainerRef } = useContext(CanvasContext);

  // Keeps the box inside the canvas. Each limit is the gap between a box edge
  // and the matching canvas edge; both rects are in viewport pixels, so the
  // gaps are pointer offsets.
  const getLimits = useCallback(() => {
    const canvas = canvasContainerRef.current?.getBoundingClientRect();
    const rect = boxRef.current?.getBoundingClientRect();
    if (!canvas || !rect) {
      return null;
    }

    return {
      minDx: canvas.left - rect.left,
      maxDx: canvas.right - rect.right,
      minDy: canvas.top - rect.top,
      maxDy: canvas.bottom - rect.bottom,
    };
  }, [canvasContainerRef, boxRef]);

  return useDrag(moveHandle, { x: 0, y: 0 }, move, getLimits);
}
