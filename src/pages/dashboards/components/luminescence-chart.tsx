import { useTranslation } from "react-i18next";
import { LUM_PARTS, LUM_STATES } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import { useChartPalette } from "../theme";
import type { LumPart, LumState } from "../types";
import { linearScale, lumState, lumValue, passes, percent } from "../utils";
import { ChartMark, MARK_HOVER_CLASS } from "./chart-mark";

const ROW_HEIGHT = 30;
const BAR_HEIGHT = 20;

export function LuminescenceLegend() {
  const { t } = useTranslation();
  const palette = useChartPalette();
  return (
    <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {LUM_STATES.map((state) => (
        <span key={state} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{
              background: palette.lumFill[state],
              outline: state === "unknown" ? `1px solid ${palette.unknownStroke}` : undefined,
            }}
          />
          {t(`dashboards_page.lum_states.${state}`)}
        </span>
      ))}
    </div>
  );
}

interface Segment {
  part: LumPart;
  state: LumState;
  count: number;
  offset: number;
  row: number;
}

export function LuminescenceChart() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, toggle } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();

  const base = species.filter((s) => passes(s, filters, ["lum"]));
  const total = base.length;
  const labelWidth = Math.min(100, Math.round(width * 0.28));
  const barX = labelWidth + 6;
  const barWidth = Math.max(60, width - barX - 4);
  const x = linearScale(total, barWidth);
  const height = LUM_PARTS.length * ROW_HEIGHT + 4;

  const segments: Segment[] = [];
  LUM_PARTS.forEach((part, row) => {
    let offset = 0;
    for (const state of LUM_STATES) {
      const count = base.filter((s) => lumState(s.lum[part]) === state).length;
      if (count) segments.push({ part, state, count, offset, row });
      offset += count;
    }
  });

  return (
    <div ref={ref} className="w-full">
      <LuminescenceLegend />
      {width > 0 ? (
        <svg
          data-chart-svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block overflow-visible"
        >
          {LUM_PARTS.map((part, row) => (
            <text
              key={part}
              x={0}
              y={row * ROW_HEIGHT + ROW_HEIGHT / 2 + 3}
              className="fill-foreground text-xs"
            >
              {t(`dashboards_page.parts.${part}`)}
            </text>
          ))}
          {segments.map((segment) => {
            const value = lumValue(segment.part, segment.state);
            const isSelected = filters.lum.includes(value);
            const segWidth = Math.max(2, x(segment.count) - 2);
            const partLabel = t(`dashboards_page.parts.${segment.part}`);
            const stateLabel = t(`dashboards_page.lum_states.${segment.state}`);
            return (
              <ChartMark
                key={value}
                transform={`translate(${barX + x(segment.offset)},${segment.row * ROW_HEIGHT + 4})`}
                label={t("dashboards_page.a11y.toggle_value", {
                  dimension: partLabel,
                  value: stateLabel,
                  count: segment.count,
                })}
                onActivate={() => toggle("lum", value)}
                tooltip={{
                  title: `${partLabel}: ${stateLabel}`,
                  rows: [
                    [
                      String(segment.count),
                      t("dashboards_page.tooltip.of_species", {
                        total,
                        percent: percent(segment.count, total),
                      }),
                    ],
                  ],
                  footer: isSelected
                    ? t("dashboards_page.tooltip.click_to_remove")
                    : t("dashboards_page.tooltip.click_to_require"),
                }}
              >
                <rect
                  className={MARK_HOVER_CLASS}
                  width={segWidth}
                  height={BAR_HEIGHT}
                  rx={4}
                  fill={palette.lumFill[segment.state]}
                  stroke={
                    isSelected
                      ? palette.ink
                      : segment.state === "unknown"
                        ? palette.unknownStroke
                        : "none"
                  }
                  strokeWidth={isSelected ? 2 : 1}
                />
                <rect
                  className="fill-transparent stroke-transparent stroke-2 group-focus-visible:stroke-foreground"
                  x={-2}
                  y={-2}
                  width={segWidth + 4}
                  height={BAR_HEIGHT + 4}
                  rx={5}
                />
                {segWidth > 26 ? (
                  <text
                    x={segWidth / 2}
                    y={BAR_HEIGHT / 2 + 4}
                    textAnchor="middle"
                    className="text-xs font-semibold tabular-nums"
                    fill={palette.lumText[segment.state]}
                  >
                    {(isSelected ? "✓ " : "") + segment.count}
                  </text>
                ) : null}
              </ChartMark>
            );
          })}
        </svg>
      ) : null}
    </div>
  );
}
