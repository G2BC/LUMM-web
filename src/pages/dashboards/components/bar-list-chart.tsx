import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import type { DimKey } from "../types";
import { countDimension, linearScale, truncate } from "../utils";
import { type ChartPalette, useChartPalette } from "../theme";
import { ChartMark, FOCUS_RING_CLASS, MARK_HOVER_CLASS } from "./chart-mark";

interface BarListChartProps {
  dim: DimKey;
  /** Fixed value order (e.g. lineages); otherwise sorted by current count. */
  order?: string[];
  color?: (_palette: ChartPalette, _value: string) => string;
  italic?: boolean;
  limit?: number;
  maxLabelWidth?: number;
  /** Heading used inside exported figures when several lists share a card. */
  exportLabel?: string;
}

const ROW_HEIGHT = 24;

export function BarListChart({
  dim,
  order,
  color,
  italic = false,
  limit,
  maxLabelWidth = 170,
  exportLabel,
}: BarListChartProps) {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, toggle, formatValue } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [expanded, setExpanded] = useState(false);

  const { all, current } = countDimension(species, filters, dim);
  const selected = filters[dim];
  const isNone = (value: string) => value === NONE;

  let values = order
    ? order.filter((value) => all.has(value))
    : [...all.keys()].sort(
        (a, b) =>
          (current.get(b) ?? 0) - (current.get(a) ?? 0) ||
          (all.get(b) ?? 0) - (all.get(a) ?? 0) ||
          formatValue(dim, a).localeCompare(formatValue(dim, b))
      );
  if (order) values = values.concat([...all.keys()].filter((value) => !order.includes(value)));
  // "No record" always last: it is a data gap, not a category.
  values = values.filter((v) => !isNone(v)).concat(values.filter(isNone));

  const hidden = limit && !expanded ? Math.max(0, values.length - limit) : 0;
  const shown = hidden ? values.slice(0, limit) : values;

  const labelWidth = Math.min(maxLabelWidth, Math.round(width * 0.42));
  const valueWidth = 34;
  const barX = labelWidth + 8;
  const barWidth = Math.max(40, width - barX - valueWidth - 6);
  const x = linearScale(Math.max(0, ...shown.map((v) => all.get(v) ?? 0)), barWidth);
  const height = shown.length * ROW_HEIGHT + 4;
  const fillFor = (value: string) =>
    isNone(value) ? palette.no : color ? color(palette, value) : palette.accent;

  return (
    <div ref={ref} className="w-full">
      {width > 0 ? (
        <svg
          data-chart-svg
          data-chart-label={exportLabel}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block overflow-visible"
        >
          {shown.map((value, index) => {
            const label = formatValue(dim, value);
            const now = current.get(value) ?? 0;
            const total = all.get(value) ?? 0;
            const isSelected = selected.includes(value);
            const dimmed = selected.length > 0 && !isSelected;
            return (
              <ChartMark
                key={value}
                transform={`translate(0,${index * ROW_HEIGHT + 2})`}
                label={t("dashboards_page.a11y.toggle_value", {
                  dimension: t(`dashboards_page.dims.${dim}`),
                  value: label,
                  count: now,
                })}
                onActivate={() => toggle(dim, value)}
                tooltip={{
                  title: label,
                  italic: italic && !isNone(value),
                  rows: [
                    [String(now), t("dashboards_page.tooltip.with_other_filters")],
                    [String(total), t("dashboards_page.tooltip.in_collection")],
                  ],
                  footer: isSelected
                    ? t("dashboards_page.tooltip.click_to_remove")
                    : t("dashboards_page.tooltip.click_to_filter"),
                }}
              >
                <rect className={FOCUS_RING_CLASS} width={width} height={ROW_HEIGHT - 2} rx={5} />
                <g opacity={dimmed ? 0.45 : 1}>
                  <text
                    x={4}
                    y={ROW_HEIGHT / 2 + 3}
                    className={`fill-foreground text-xs ${italic && !isNone(value) ? "italic" : ""}`}
                    fontWeight={isSelected ? 700 : 400}
                  >
                    {(isSelected ? "✓ " : "") + truncate(label, labelWidth - 8)}
                  </text>
                  <rect
                    x={barX}
                    y={6}
                    height={10}
                    rx={3}
                    width={Math.max(2, x(total))}
                    fill={palette.ghost}
                  />
                  <rect
                    className={MARK_HOVER_CLASS}
                    x={barX}
                    y={6}
                    height={10}
                    rx={3}
                    width={now ? Math.max(3, x(now)) : 0}
                    fill={fillFor(value)}
                  />
                  <text
                    x={width - 4}
                    y={ROW_HEIGHT / 2 + 3}
                    textAnchor="end"
                    className="fill-foreground text-xs font-semibold tabular-nums"
                  >
                    {now}
                  </text>
                </g>
              </ChartMark>
            );
          })}
        </svg>
      ) : null}
      {limit && values.length > limit ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 text-muted-foreground"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded
            ? t("dashboards_page.show_less")
            : t("dashboards_page.show_all", { count: values.length })}
        </Button>
      ) : null}
    </div>
  );
}
