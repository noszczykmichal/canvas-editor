import { ControlsIcons } from "@/utils/types";
import TextIcon from "@/icons/TextIcon";
import ImageField from "@/icons/ImageField";
import BackgroundImage from "@/icons/BackgroundImage";
import "@/components/CanvasControls/ControlButton/ControlIcon/ControlIcon.scss";

interface ControlIconProps {
  iconType: ControlsIcons;
}

export default function ControlIcon({ iconType }: ControlIconProps) {
  // Every ControlsIcons value has an entry, so there's no fallback case.
  const icons: Record<ControlsIcons, React.JSX.Element> = {
    textArea: <TextIcon className="control-svg" />,
    image: <ImageField className="control-svg" />,
    background: <BackgroundImage className="control-svg" />,
  };

  return icons[iconType];
}
