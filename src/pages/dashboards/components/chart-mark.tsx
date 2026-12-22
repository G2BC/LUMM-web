import type { KeyboardEvent, ReactNode } from "react";
import { useChartTooltip, type TooltipContent } from "../tooltip-context";

interface ChartMarkProps {
  label: string;
  tooltip: TooltipContent;
  onActivate: () => void;
  transform?: string;
  /**
   * Species-level marks (one per record) opt out of the tab order: there can be hundreds,
   * and the species table below the charts is their keyboard-accessible equivalent.
   */
  focusable?: boolean;
  children: ReactNode;
}

/**
 * Clickable, keyboard-focusable SVG group. Hover and focus show the same tooltip;
 * Enter/Space activate. A child rect with FOCUS_RING_CLASS draws the focus outline.
 */
export function ChartMark({
  label,
  tooltip,
  onActivate,
  transform,
  focusable = true,
  children,
}: ChartMarkProps) {
  const { show, hide } = useChartTooltip();

  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate();
    }
  }

  return (
    <g
      role="button"
      tabIndex={focusable ? 0 : -1}
      aria-label={label}
      transform={transform}
      className="group cursor-pointer outline-none"
      onClick={() => {
        hide();
        onActivate();
      }}
      onKeyDown={handleKeyDown}
      onPointerMove={(event) => show(event.clientX, event.clientY, tooltip)}
      onPointerLeave={hide}
      onFocus={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        show(box.left + box.width / 2, box.bottom, tooltip);
      }}
      onBlur={hide}
    >
      {children}
    </g>
  );
}

/** Focus outline rect for ChartMark children. */
export const FOCUS_RING_CLASS =
  "fill-transparent stroke-transparent stroke-2 group-focus-visible:stroke-foreground";

/** Hover feedback for the data mark inside a ChartMark. */
export const MARK_HOVER_CLASS = "transition-opacity group-hover:opacity-80";
