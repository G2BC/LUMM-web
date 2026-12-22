import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TooltipContext, type TooltipContent } from "../tooltip-context";

interface TooltipState {
  x: number;
  y: number;
  content: TooltipContent;
}

export function ChartTooltipProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TooltipState | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });

  const show = useCallback((x: number, y: number, content: TooltipContent) => {
    setState({ x, y, content });
  }, []);
  const hide = useCallback(() => setState(null), []);
  const api = useMemo(() => ({ show, hide }), [show, hide]);

  useLayoutEffect(() => {
    if (!state || !boxRef.current) return;
    const { offsetWidth: width, offsetHeight: height } = boxRef.current;
    let left = state.x + 14;
    let top = state.y + 14;
    if (left + width > window.innerWidth - 8) left = state.x - width - 14;
    if (top + height > window.innerHeight - 8) top = state.y - height - 14;
    setPosition({ left: Math.max(8, left), top: Math.max(8, top) });
  }, [state]);

  return (
    <TooltipContext.Provider value={api}>
      {children}
      {state ? (
        <div
          ref={boxRef}
          role="tooltip"
          className="pointer-events-none fixed z-50 max-w-72 rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground shadow-lg"
          style={{ left: position.left, top: position.top }}
        >
          <p className={cn("mb-1 font-semibold", state.content.italic && "italic")}>
            {state.content.title}
          </p>
          {state.content.rows?.map(([value, label]) => (
            <p key={`${value}-${label}`} className="flex gap-2">
              <span className="min-w-6 font-semibold tabular-nums">{value}</span>
              <span className="text-muted-foreground">{label}</span>
            </p>
          ))}
          {state.content.footer ? (
            <p className="mt-1 text-muted-foreground">{state.content.footer}</p>
          ) : null}
        </div>
      ) : null}
    </TooltipContext.Provider>
  );
}
