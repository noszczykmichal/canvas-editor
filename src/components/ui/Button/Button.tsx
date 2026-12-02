import { KeyboardEvent, ReactNode, RefObject, useId } from "react";

interface ButtonProps {
  children: ReactNode;
  className: string;
  ariaLabel: string;
  // Extra instructions read by screen readers after the label.
  hint?: string;
  onClick?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  ref?: RefObject<HTMLButtonElement | null>;
}

export default function Button({
  children,
  className,
  ariaLabel,
  hint,
  onClick,
  onKeyDown,
  ref,
}: ButtonProps) {
  const hintId = useId();

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={ariaLabel}
        aria-describedby={hint ? hintId : undefined}
        onClick={onClick}
        onKeyDown={onKeyDown}
        ref={ref}
      >
        {children}
      </button>
      {/* Hidden, but aria-describedby still reads hidden text. */}
      {hint && (
        <span id={hintId} hidden>
          {hint}
        </span>
      )}
    </>
  );
}
