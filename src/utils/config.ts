import { ControlData } from "@/utils/types";

export const textAreaFontColors = [
  { value: "#353535", label: "black" },
  { value: "#FFFFFF", label: "white" },
  { value: "#cb0000", label: "red" },
  { value: "#0055ff", label: "blue" },
  { value: "#00DA16", label: "green" },
];

export const controlsConfig: ControlData[] = [
  { label: "text", icon: "textArea" },
  { label: "image", icon: "image" },
  { label: "background", icon: "background" },
];

// Read by screen readers after the move button's label.
export const moveHint =
  "Use the arrow keys to move. Hold Shift to move faster.";

// Read by screen readers after the resize button's label.
export const resizeHint =
  "Use the arrow keys to resize. Hold Shift to resize faster.";
