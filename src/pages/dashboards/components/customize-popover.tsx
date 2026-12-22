import { ArrowDown, ArrowUp, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ChartLayoutItem } from "../types";

interface CustomizePopoverProps {
  items: ChartLayoutItem[];
  onChange: (_items: ChartLayoutItem[]) => void;
  onReset: () => void;
}

/** Show/hide and reorder the charts of the current view (kept in memory for this visit). */
export function CustomizePopover({ items, onChange, onReset }: CustomizePopoverProps) {
  const { t } = useTranslation();

  function move(index: number, delta: -1 | 1) {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  }

  function setVisible(index: number, visible: boolean) {
    onChange(items.map((item, i) => (i === index ? { ...item, visible } : item)));
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          {t("dashboards_page.customize.button")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <p className="mb-1 text-sm font-semibold text-foreground">
          {t("dashboards_page.customize.title")}
        </p>
        <p className="mb-3 text-xs text-muted-foreground">{t("dashboards_page.customize.hint")}</p>
        <ul className="space-y-1">
          {items.map((item, index) => {
            const title = t(`dashboards_page.charts.${item.id}.title`);
            const inputId = `dashboards-chart-${item.id}`;
            return (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded px-1 py-1 hover:bg-muted/60"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  className="h-4 w-4 accent-lumm-link"
                  checked={item.visible}
                  onChange={(event) => setVisible(index, event.target.checked)}
                />
                <label htmlFor={inputId} className="flex-1 text-sm text-foreground">
                  {title}
                </label>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={t("dashboards_page.customize.move_up", { title })}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={t("dashboards_page.customize.move_down", { title })}
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
        <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={onReset}>
          {t("dashboards_page.customize.reset")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
