import { createContext, useContext } from "react";

export interface TooltipContent {
  title: string;
  italic?: boolean;
  /** [value, label] pairs; the value is the emphasized part. */
  rows?: [string, string][];
  footer?: string;
}

export interface TooltipApi {
  show: (_x: number, _y: number, _content: TooltipContent) => void;
  hide: () => void;
}

export const TooltipContext = createContext<TooltipApi>({
  show: () => undefined,
  hide: () => undefined,
});

export function useChartTooltip() {
  return useContext(TooltipContext);
}
