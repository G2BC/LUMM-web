import { useTranslation } from "react-i18next";
import { NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import { countDimension, niceTicks } from "../utils";
import { useChartPalette } from "../theme";
import { ChartMark, FOCUS_RING_CLASS, MARK_HOVER_CLASS } from "./chart-mark";

const HEIGHT = 190;
const MARGIN = { top: 10, right: 4, bottom: 24, left: 28 };

export function DecadeChart() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, toggle, formatValue } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();

  const { all, current } = countDimension(species, filters, "decade");
  const years = species.map((s) => s.year).filter((y): y is number => y !== null);
  const first = years.length ? Math.floor(Math.min(...years) / 10) * 10 : 1820;
  const last = years.length ? Math.floor(Math.max(...years) / 10) * 10 : 2020;
  const decades: string[] = [];
  for (let decade = first; decade <= last; decade += 10) decades.push(String(decade));
  if (all.has(NONE)) decades.push(NONE);

  const ticks = niceTicks(Math.max(0, ...decades.map((d) => all.get(d) ?? 0)));
  const yMax = ticks[ticks.length - 1] || 1;
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const step = decades.length ? plotWidth / decades.length : 0;
  const barWidth = Math.max(2, step * 0.8);
  const xOf = (index: number) => MARGIN.left + index * step + (step - barWidth) / 2;
  const yOf = (value: number) =>
    HEIGHT - MARGIN.bottom - (value / yMax) * (HEIGHT - MARGIN.top - MARGIN.bottom);
  const labelEvery = width < 520 ? 4 : 2;
  const selected = filters.decade;

  return (
    <div ref={ref} className="w-full">
      {width > 0 ? (
        <svg
          data-chart-svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className="block overflow-visible"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={yOf(tick)}
                y2={yOf(tick)}
                stroke={palette.grid}
              />
              <text
                x={MARGIN.left - 6}
                y={yOf(tick) + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {tick}
              </text>
            </g>
          ))}
          {decades.map((decade, index) => {
            const total = all.get(decade) ?? 0;
            const now = current.get(decade) ?? 0;
            const isSelected = selected.includes(decade);
            const dimmed = selected.length > 0 && !isSelected;
            const label = formatValue("decade", decade);
            const bar = (value: number, fill: string, className?: string) =>
              value ? (
                <rect
                  className={className}
                  x={xOf(index)}
                  y={yOf(value)}
                  width={barWidth}
                  height={yOf(0) - yOf(value)}
                  rx={Math.min(3, barWidth / 2)}
                  fill={fill}
                  stroke={isSelected ? palette.ink : "none"}
                  strokeWidth={1.5}
                />
              ) : null;
            const content = (
              <g opacity={dimmed ? 0.45 : 1}>
                {bar(total, palette.ghost)}
                {bar(now, decade === NONE ? palette.no : palette.accent, MARK_HOVER_CLASS)}
              </g>
            );
            if (!total) return <g key={decade}>{content}</g>;
            return (
              <ChartMark
                key={decade}
                label={t("dashboards_page.a11y.toggle_value", {
                  dimension: t("dashboards_page.dims.decade"),
                  value: label,
                  count: now,
                })}
                onActivate={() => toggle("decade", decade)}
                tooltip={{
                  title: label,
                  rows: [
                    [String(now), t("dashboards_page.tooltip.with_other_filters")],
                    [String(total), t("dashboards_page.tooltip.in_collection")],
                  ],
                  footer: isSelected
                    ? t("dashboards_page.tooltip.click_to_remove")
                    : t("dashboards_page.tooltip.click_to_filter"),
                }}
              >
                <rect
                  className={FOCUS_RING_CLASS}
                  x={xOf(index) - 2}
                  y={MARGIN.top}
                  width={barWidth + 4}
                  height={HEIGHT - MARGIN.top - MARGIN.bottom}
                />
                {content}
              </ChartMark>
            );
          })}
          <line
            x1={MARGIN.left}
            x2={width - MARGIN.right}
            y1={yOf(0)}
            y2={yOf(0)}
            stroke={palette.axis}
          />
          {decades.map((decade, index) =>
            index % labelEvery === 0 || decade === NONE ? (
              <text
                key={decade}
                x={xOf(index) + barWidth / 2}
                y={HEIGHT - 6}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {decade === NONE ? t("dashboards_page.no_date_short") : decade}
              </text>
            ) : null
          )}
        </svg>
      ) : null}
    </div>
  );
}
