import { useEffect, useRef, useContext, useCallback, RefObject } from "react";
import { flushSync } from "react-dom";
import { CSSTransition } from "react-transition-group";

import Warning from "@/icons/Warning";
import CloseIcon from "@/icons/CloseIcon";
import { uiSliceActions } from "@/store/uiSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import CanvasContext from "@/store/context";
import "@/components/ui/Modal/Modal.scss";

export default function Modal() {
  const isModalOpen = useAppSelector((state) => state.ui.isModalOpen);
  const nodeRef = useRef(null);
  const {
    setBackgroundImage,
    setImageBoxBackground,
    setIsBackdropOpen,
    setIsModalOpen,
    setIsTextFieldAdded,
  } = uiSliceActions;
  const dispatch = useAppDispatch();
  const { addTextButtonRef, resetButtonRef } = useContext(CanvasContext);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(
    (focusTarget: RefObject<HTMLButtonElement | null>) => {
      flushSync(() => {
        dispatch(setIsBackdropOpen(false));
        dispatch(setIsModalOpen(false));
      });
      focusTarget.current?.focus();
    },
    [dispatch, setIsBackdropOpen, setIsModalOpen],
  );

  const onCancelHandler = useCallback(
    () => close(resetButtonRef),
    [close, resetButtonRef],
  );

  const onResetHandler = () => {
    dispatch(setIsTextFieldAdded(false));
    dispatch(setImageBoxBackground(""));
    dispatch(setBackgroundImage(""));
    close(addTextButtonRef);
  };

  useEffect(() => {
    if (!isModalOpen) return undefined;

    const onEscapeKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancelHandler();
      }
    };

    window.addEventListener("keydown", onEscapeKeyDown);

    return () => window.removeEventListener("keydown", onEscapeKeyDown);
  }, [isModalOpen, onCancelHandler]);

  return (
    <CSSTransition
      in={isModalOpen}
      timeout={300}
      classNames="fade-down"
      mountOnEnter
      unmountOnExit
      nodeRef={nodeRef}
      onEnter={() => cancelButtonRef.current?.focus()}
    >
      <div
        className="modal"
        ref={nodeRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-dialog-title"
      >
        <header className="modal__header">
          <button
            type="button"
            className="header__close-button"
            onClick={onCancelHandler}
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </header>
        <div className="modal__wrapper">
          <Warning />
          <h2 className="wrapper__title" id="reset-dialog-title">
            Warning
          </h2>
          <p className="wrapper__text">
            You’re about to reset whole process. Are you sure you want to do it?
          </p>
        </div>
        <div className="modal__controls">
          <button
            type="button"
            onClick={onCancelHandler}
            className="controls__button"
            ref={cancelButtonRef}
          >
            Cancel
          </button>
          <button
            type="button"
            className="controls__button controls__button--violette primary-button"
            onClick={onResetHandler}
          >
            Reset
          </button>
        </div>
      </div>
    </CSSTransition>
  );
}
