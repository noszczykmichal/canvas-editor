import { RefObject, useContext } from "react";

import type { ControlData, ControlsIcons } from "@/utils/types";
import ControlIcon from "@/components/CanvasControls/ControlButton/ControlIcon/ControlIcon";
import CanvasContext from "@/store/context";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { uiSliceActions } from "@/store/uiSlice";
import "@/components/CanvasControls/ControlButton/ControlButton.scss";

export default function ControlButton({ label, icon }: ControlData) {
  const { fileInputRef, addTextButtonRef, addImageButtonRef } =
    useContext(CanvasContext);
  const { setIsBackdropOpen, setIsTextFieldAdded } = uiSliceActions;
  const dispatch = useAppDispatch();

  const isTextFieldAdded = useAppSelector((state) => state.ui.isTextFieldAdded);
  const backgroundImage = useAppSelector((state) => state.ui.backgroundImage);
  const imageBoxBackground = useAppSelector(
    (state) => state.ui.imageBoxBackground,
  );

  const textAreaHandler = () => {
    dispatch(setIsTextFieldAdded(true));
  };

  const imageHandler = () => {
    dispatch(setIsBackdropOpen(true));
    fileInputRef?.current?.click();
    fileInputRef?.current?.setAttribute("data-source", "imageBox");
  };

  const backgroundHandler = () => {
    dispatch(setIsBackdropOpen(true));
    fileInputRef?.current?.click();
    fileInputRef?.current?.setAttribute("data-source", "background");
  };

  // Each control is disabled while its element is on the canvas.
  const controls: Record<
    ControlsIcons,
    { onClick: () => void; isDisabled: boolean }
  > = {
    textArea: { onClick: textAreaHandler, isDisabled: isTextFieldAdded },
    image: { onClick: imageHandler, isDisabled: !!imageBoxBackground },
    background: { onClick: backgroundHandler, isDisabled: !!backgroundImage },
  };
  const control = controls[icon];
  // TextArea and ImageBox focus their control through these refs after being
  // deleted. Kept apart from `controls` so reading its values isn't seen as
  // reading a ref during render (react-hooks/refs).
  const buttonRefs: Partial<
    Record<ControlsIcons, RefObject<HTMLButtonElement | null>>
  > = { textArea: addTextButtonRef, image: addImageButtonRef };

  return (
    <button
      type="button"
      className="control-button"
      ref={buttonRefs[icon]}
      onClick={control.onClick}
      disabled={control.isDisabled}
    >
      <ControlIcon iconType={icon} />
      {label}
    </button>
  );
}
