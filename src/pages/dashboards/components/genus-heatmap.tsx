import { useTranslation } from "react-i18next";
import { LUM_PARTS } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import {
  labelOnFill,
  lumState,
  lumValue,
  passes,
  percent,
  sequentialColor,
  truncate,
} from "../utils";
import { useChartPalette } from "../theme";
import { ChartMark, FOCUS_RING_CLASS, MARK_HOVER_CLASS } from "./chart-mark";

const TOP_GENERA = 14;
const ROW_HEIGHT = 24;
const HEADER = 26;
const LEGEND = 48;

export function GenusHeatmap() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, toggle, setDimensions } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();

  // Alternatives stay visible: the chart ignores its own dimensions (genus and structures).
  const base = species.filter((s) => passes(s, filters, ["genus", "lum"]));
  const byGenus = new Map<string, typeof base>();
  for (const s of base) byGenus.set(s.genus, [...(byGenus.get(s.genus) ?? []), s]);
  const genera = [...byGenus.entries()]
    .sort(([a, as], [b, bs]) => bs.length - as.length || a.localeCompare(b))
    .slice(0, TOP_GENERA);

  const labelWidth = Math.min(130, Math.round(width * 0.3));
  const cellWidth = Math.max(28, (width - labelWidth) / LUM_PARTS.length);
  const height = HEADER + genera.length * ROW_HEIGHT + LEGEND;

  return (
    <div ref={ref} className="w-full">
      {width > 0 && genera.length ? (
        <svg
          data-chart-svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block"
        >
          {LUM_PARTS.map((part, column) => (
            <text
              key={part}
              x={labelWidth + column * cellWidth + cellWidth / 2}
              y={16}
              textAnchor="middle"
              className="fill-muted-foreground text-[11px] font-semibold"
            >
              {truncate(
                t(`dashboards_page.${cellWidth > 100 ? "parts" : "parts_short"}.${part}`),
                cellWidth - 4,
                11
              )}
            </text>
          ))}
          {genera.map(([genus, members], row) => {
            const y = HEADER + row * ROW_HEIGHT;
            const genusSelected = filters.genus.includes(genus);
            return (
              <g key={genus}>
                <ChartMark
                  label={t("dashboards_page.a11y.toggle_value", {
                    dimension: t("dashboards_page.dims.genus"),
                    value: genus,
                    count: members.length,
                  })}
                  onActivate={() => toggle("genus", genus)}
                  tooltip={{
                    title: genus,
                    italic: true,
                    rows: [
                      [String(members.length), t("dashboards_page.tooltip.with_other_filters")],
                    ],
                    footer: genusSelected
                      ? t("dashboards_page.tooltip.click_to_remove")
                      : t("dashboards_page.tooltip.click_to_filter"),
                  }}
                >
                  <rect
                    className={FOCUS_RING_CLASS}
                    x={0}
                    y={y}
                    width={labelWidth - 4}
                    height={ROW_HEIGHT - 2}
                    rx={4}
                  />
                  <text
                    x={4}
                    y={y + ROW_HEIGHT / 2 + 3}
                    className="fill-foreground text-xs italic"
                    fontWeight={genusSelected ? 700 : 400}
                  >
                    {truncate(genus, labelWidth - 40)}
                    <tspan className="fill-muted-foreground not-italic" fontStyle="normal">
                      {` ${members.length}`}
                    </tspan>
                  </text>
                </ChartMark>
                {LUM_PARTS.map((part, column) => {
                  const yes = members.filter((s) => lumState(s.lum[part]) === "yes").length;
                  const no = members.filter((s) => lumState(s.lum[part]) === "no").length;
                  const unknown = members.length - yes - no;
                  const share = members.length ? yes / members.length : 0;
                  const value = lumValue(part, "yes");
                  const isSelected = genusSelected && filters.lum.includes(value);
                  const partLabel = t(`dashboards_page.parts.${part}`);
                  return (
                    <ChartMark
                      key={part}
                      label={t("dashboards_page.a11y.heatmap_cell", {
                        genus,
                        part: partLabel,
                        count: yes,
                        total: members.length,
                      })}
                      onActivate={() =>
                        setDimensions(
                          isSelected ? { genus: [], lum: [] } : { genus: [genus], lum: [value] }
                        )
                      }
                      tooltip={{
                        title: `${genus} · ${partLabel}`,
                        rows: [
                          [
                            String(yes),
                            t("dashboards_page.tooltip.luminescent_of", {
                              total: members.length,
                              percent: percent(yes, members.length),
                            }),
                          ],
                          [String(no), t("dashboards_page.lum_states.no")],
                          [String(unknown), t("dashboards_page.lum_states.unknown")],
                        ],
                        footer: isSelected
                          ? t("dashboards_page.tooltip.click_to_remove")
                          : t("dashboards_page.tooltip.click_to_filter_cell"),
                      }}
                    >
                      <rect
                        className={MARK_HOVER_CLASS}
                        x={labelWidth + column * cellWidth + 1}
                        y={y}
                        width={cellWidth - 2}
                        height={ROW_HEIGHT - 2}
                        rx={3}
                        fill={
                          yes
                            ? sequentialColor(share, palette.seqLow, palette.seqHigh)
                            : palette.unknown
                        }
                        stroke={isSelected ? palette.ink : yes ? "none" : palette.unknownStroke}
                        strokeWidth={isSelected ? 2 : 1}
                      />
                      <rect
                        className={FOCUS_RING_CLASS}
                        x={labelWidth + column * cellWidth - 1}
                        y={y - 2}
                        width={cellWidth + 2}
                        height={ROW_HEIGHT + 2}
                        rx={4}
                      />
                      {yes ? (
                        <text
                          x={labelWidth + column * cellWidth + cellWidth / 2}
                          y={y + ROW_HEIGHT / 2 + 3}
                          textAnchor="middle"
                          className="text-[11px] font-semibold tabular-nums"
                          fill={labelOnFill(palette, share)}
                        >
                          {yes}
                        </text>
                      ) : null}
                    </ChartMark>
                  );
                })}
              </g>
            );
          })}
          <g transform={`translate(0,${HEADER + genera.length * ROW_HEIGHT + 14})`}>
            <defs>
              <linearGradient id="genus-heatmap-ramp">
                <stop offset="0%" stopColor={palette.seqLow} />
                <stop offset="100%" stopColor={palette.seqHigh} />
              </linearGradient>
            </defs>
            <text x={0} y={0} className="fill-muted-foreground text-[11px]">
              {t("dashboards_page.heatmap.legend")}
            </text>
            <rect y={7} width={120} height={8} rx={2} fill="url(#genus-heatmap-ramp)" />
            <text x={0} y={27} className="fill-muted-foreground text-[10px]">
              0%
            </text>
            <text x={120} y={27} textAnchor="end" className="fill-muted-foreground text-[10px]">
              100%
            </text>
          </g>
        </svg>
      ) : null}
      {byGenus.size > TOP_GENERA ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("dashboards_page.heatmap.top_note", { shown: TOP_GENERA, total: byGenus.size })}
        </p>
      ) : null}
    </div>
  );
}
