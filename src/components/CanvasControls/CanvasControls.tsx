import { useContext } from "react";
import html2canvas from "html2canvas";

import Logo from "@/icons/Logo";
import ResetButton from "@/components/CanvasControls/ResetButton/ResetButton";
import Controls from "@/components/CanvasControls/Controls/Controls";
import CanvasContext from "@/store/context";
import useFocusBack from "@/hooks/useFocusBack";
import { useAppSelector } from "@/store/hooks";
import "@/components/CanvasControls/CanvasControls.scss";

export default function CanvasControls() {
  const { canvasContainerRef, textAreaRef, textAreaDivCloneRef } =
    useContext(CanvasContext);

  const { addWindowListener, handleFocusBack } = useFocusBack();
  const isTextFieldAdded = useAppSelector((state) => state.ui.isTextFieldAdded);
  const imageBoxBackground = useAppSelector(
    (state) => state.ui.imageBoxBackground,
  );
  const backgroundImage = useAppSelector((state) => state.ui.backgroundImage);

  const isExportDisabled = !(
    isTextFieldAdded ||
    !!imageBoxBackground ||
    !!backgroundImage
  );
  const saveImage = async (blob: Blob) => {
    try {
      /* If the 'showSaveFilePicker' method on window object does not exist than fallback will download to the standard system location */
      if (!(window as any).showSaveFilePicker) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "poster.png";
        link.click();
        return;
      }

      const handle = await (window as any).showSaveFilePicker({
        suggestedName: "poster.png",
        types: [
          {
            description: "PNG Image",
            accept: { "image/png": [".png"] },
          },
        ],
      });

      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
    } catch (error) {
      handleFocusBack();
      // eslint-disable-next-line prettier/prettier, no-console
      console.error("Error saving file:", error);
    }
  };

  const handleDownload = async () => {
    const canvasEl = canvasContainerRef.current;
    if (!canvasEl) {
      return;
    }
    addWindowListener();
    const textAreaEl = textAreaRef.current;
    const textAreaDivEl = textAreaDivCloneRef.current;

    /* setting a fixed height and width for canvas- turns out html2canvas needs that to generate clear and unblurred images */
    canvasEl.style.height = `${canvasEl.clientHeight}px`;
    canvasEl.style.width = `${canvasEl.clientWidth}px`;
    /* if textArea is added, replacing it with div because text inside text area seems to be cut of in some unexpected places  */
    if (textAreaEl && textAreaDivEl) {
      textAreaDivEl.innerText = textAreaEl.value;
      textAreaEl.style.display = "none";
      textAreaDivEl.style.display = "block";
    }

    const SCALE_FACTOR = 2;

    // The canvas and the text field are restored in finally, so a failed
    // capture doesn't leave them pinned and swapped. The save dialog never
    // opens then, so the backdrop has to be closed here too.
    try {
      const canvas = await html2canvas(canvasEl, {
        useCORS: true,
        backgroundColor: null,
        scale: SCALE_FACTOR,
      });

      const finalCanvas = document.createElement("canvas");
      finalCanvas.width = 1080;
      finalCanvas.height = 1350;

      const ctx = finalCanvas.getContext("2d");
      if (!ctx) {
        throw new Error("2d canvas context is unavailable");
      }

      ctx.drawImage(canvas, 0, 0, 1080, 1350);

      finalCanvas.toBlob((blob) => {
        if (blob) {
          saveImage(blob);
          return;
        }
        handleFocusBack();
      }, "image/png");
    } catch (error) {
      handleFocusBack();
      // eslint-disable-next-line no-console
      console.error("Error exporting image:", error);
    } finally {
      canvasEl.style.height = "unset";
      canvasEl.style.width = "unset";

      if (textAreaEl && textAreaDivEl) {
        textAreaEl.style.display = "unset";
        textAreaDivEl.style.display = "none";
      }
    }
  };

  return (
    <div className="controls__wrapper">
      <header className="controls__header">
        <div className="header__logo-wrapper">
          <Logo />
          <h1 className="logo-wrapper__title">CanvasEditor</h1>
        </div>
        <ResetButton />
      </header>
      <hr className="controls__hr" />
      <p className="controls__add-content">Add content</p>
      <Controls />
      <hr className="controls__hr" />
      <button
        type="button"
        className="controls__export-button primary-button"
        onClick={handleDownload}
        disabled={isExportDisabled}
      >
        Export to PNG
      </button>
    </div>
  );
}
