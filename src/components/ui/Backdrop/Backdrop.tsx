/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useContext, useRef } from "react";
import { flushSync } from "react-dom";
import { CSSTransition } from "react-transition-group";

import CanvasContext from "@/store/context";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { uiSliceActions } from "@/store/uiSlice";
import "@/components/ui/Backdrop/Backdrop.scss";

export default function Backdrop() {
  const isBackdropOpen = useAppSelector((state) => state.ui.isBackdropOpen);
  const isModalOpen = useAppSelector((state) => state.ui.isModalOpen);
  const { setIsBackdropOpen, setIsModalOpen } = uiSliceActions;
  const { resetButtonRef } = useContext(CanvasContext);
  const dispatch = useAppDispatch();
  const nodeRef = useRef<HTMLDivElement>(null);

  // The backdrop also covers the file picker and the export dialog, so focus
  // goes back to Reset only when the click closed the reset dialog. flushSync
  // lifts inert from <main> first, otherwise the focus would be ignored.
  const onBackdropClick = () => {
    flushSync(() => {
      dispatch(setIsBackdropOpen(false));
      dispatch(setIsModalOpen(false));
    });
    if (isModalOpen) {
      resetButtonRef.current?.focus();
    }
  };

  return (
    <CSSTransition
      nodeRef={nodeRef}
      in={isBackdropOpen}
      timeout={300}
      classNames="fade"
      mountOnEnter
      unmountOnExit
    >
      {/* Decorative overlay with no role or name, hence the test id. */}
      <div
        className="backdrop"
        onClick={onBackdropClick}
        ref={nodeRef}
        data-testid="backdrop"
      />
    </CSSTransition>
  );
}
