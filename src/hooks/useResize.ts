import { RefObject, useCallback, useContext } from "react";

import useDrag from "@/hooks/useDrag";
import type { CanvasBoxType } from "@/utils/types";
import CanvasContext from "@/store/context";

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

export default function useResize(
  resizeHandle: RefObject<HTMLButtonElement | null>,
  resizedElementType: CanvasBoxType,
  resizedElementRef: RefObject<HTMLDivElement | null>,
) {
  const { canvasContainerRef } = useContext(CanvasContext);

  const getLimits = useCallback(() => {
    const canvas = canvasContainerRef.current?.getBoundingClientRect();
    const rect = resizedElementRef.current?.getBoundingClientRect();
    if (!canvas || !rect) {
      return null;
    }

    return {
      minDx: canvas.left - rect.left,
      maxDx: canvas.right - rect.right,
      minDy: canvas.top - rect.top,
      maxDy: canvas.bottom - rect.bottom,
    };
  }, [canvasContainerRef, resizedElementRef]);

  return useDrag(
    resizeHandle,
    INITIAL_SIZE[resizedElementType],
    resize,
    getLimits,
  );
}
