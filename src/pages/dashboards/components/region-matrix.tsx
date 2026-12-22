import { useTranslation } from "react-i18next";
import { LINEAGE_ORDER, NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import { labelOnFill, lineageColor, passes, sequentialColor, truncate } from "../utils";
import { useChartPalette } from "../theme";
import { ChartMark, FOCUS_RING_CLASS, MARK_HOVER_CLASS } from "./chart-mark";

const ROW_HEIGHT = 26;
const HEADER = 30;
const TOTAL = "__total__";

export function RegionMatrix() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, toggle, setDimensions, formatValue } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();

  // The matrix ignores its own dimensions so every region × lineage combination stays visible.
  const base = species.filter((s) => passes(s, filters, ["region", "lineage"]));
  const lineages = LINEAGE_ORDER.filter((lineage) => species.some((s) => s.lineage === lineage));
  const regions = [...new Set(species.flatMap((s) => s.dims.region))]
    .filter((code) => code !== NONE)
    .map((code) => ({ code, count: base.filter((s) => s.dims.region.includes(code)).length }))
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));

  const counts = new Map<string, number>();
  for (const s of base) {
    for (const code of s.dims.region) {
      counts.set(`${code}|${s.lineage}`, (counts.get(`${code}|${s.lineage}`) ?? 0) + 1);
    }
  }
  const max = Math.max(1, ...counts.values());
  const maxTotal = Math.max(1, ...regions.map((r) => r.count));

  const columns = [...lineages, TOTAL];
  const labelWidth = Math.min(190, Math.round(width * 0.34));
  const cellWidth = Math.max(30, (width - labelWidth) / columns.length);
  const height = HEADER + regions.length * ROW_HEIGHT + 4;

  return (
    <div ref={ref} className="w-full">
      {width > 0 ? (
        <svg
          data-chart-svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block"
        >
          {columns.map((column, index) => {
            const x = labelWidth + index * cellWidth;
            if (column === TOTAL) {
              return (
                <text
                  key={column}
                  x={x + cellWidth / 2}
                  y={HEADER - 10}
                  textAnchor="middle"
                  className="fill-foreground/80 text-[11px] font-semibold"
                >
                  {t("dashboards_page.region_matrix.total")}
                </text>
              );
            }
            const selected = filters.lineage.includes(column);
            return (
              <ChartMark
                key={column}
                label={t("dashboards_page.a11y.toggle_value", {
                  dimension: t("dashboards_page.dims.lineage"),
                  value: column,
                  count: base.filter((s) => s.lineage === column).length,
                })}
                onActivate={() => toggle("lineage", column)}
                tooltip={{
                  title: column,
                  footer: selected
                    ? t("dashboards_page.tooltip.click_to_remove")
                    : t("dashboards_page.tooltip.click_to_filter"),
                }}
              >
                <rect
                  className={FOCUS_RING_CLASS}
                  x={x + 1}
                  y={2}
                  width={cellWidth - 2}
                  height={HEADER - 6}
                  rx={4}
                />
                <rect
                  x={x + cellWidth / 2 - 4}
                  y={4}
                  width={8}
                  height={4}
                  rx={1}
                  fill={lineageColor(palette, column)}
                />
                <text
                  x={x + cellWidth / 2}
                  y={HEADER - 10}
                  textAnchor="middle"
                  className="fill-foreground/80 text-[10px]"
                  fontWeight={selected ? 700 : 500}
                >
                  {truncate(column, cellWidth - 2, 10)}
                </text>
              </ChartMark>
            );
          })}
          {regions.map(({ code, count }, row) => {
            const y = HEADER + row * ROW_HEIGHT;
            const regionLabel = formatValue("region", code);
            const regionSelected = filters.region.includes(code);
            return (
              <g key={code}>
                <ChartMark
                  label={t("dashboards_page.a11y.toggle_value", {
                    dimension: t("dashboards_page.dims.region"),
                    value: regionLabel,
                    count,
                  })}
                  onActivate={() => toggle("region", code)}
                  tooltip={{
                    title: regionLabel,
                    rows: [[String(count), t("dashboards_page.tooltip.with_other_filters")]],
                    footer: regionSelected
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
                    className="fill-foreground text-xs"
                    fontWeight={regionSelected ? 700 : 400}
                  >
                    <tspan className="fill-muted-foreground font-mono text-[11px]">{code}</tspan>
                    {` ${truncate(regionLabel, labelWidth - 40)}`}
                  </text>
                </ChartMark>
                {columns.map((column, index) => {
                  const isTotal = column === TOTAL;
                  const value = isTotal ? count : (counts.get(`${code}|${column}`) ?? 0);
                  const share = value / (isTotal ? maxTotal : max);
                  const isSelected = isTotal
                    ? regionSelected && !filters.lineage.length
                    : regionSelected && filters.lineage.includes(column);
                  const x = labelWidth + index * cellWidth;
                  const cell = (
                    <>
                      <rect
                        className={value ? MARK_HOVER_CLASS : undefined}
                        x={x + 1}
                        y={y}
                        width={cellWidth - 2}
                        height={ROW_HEIGHT - 2}
                        rx={3}
                        fill={
                          value
                            ? sequentialColor(share, palette.seqLow, palette.seqHigh)
                            : palette.surface
                        }
                        stroke={isSelected ? palette.ink : value ? "none" : palette.gridFaint}
                        strokeWidth={isSelected ? 2 : 1}
                      />
                      <text
                        x={x + cellWidth / 2}
                        y={y + ROW_HEIGHT / 2 + 3}
                        textAnchor="middle"
                        className="text-[11px] tabular-nums"
                        fontWeight={isTotal ? 700 : 500}
                        fill={value ? labelOnFill(palette, share) : palette.emptyText}
                      >
                        {value || "·"}
                      </text>
                    </>
                  );
                  if (!value) return <g key={column}>{cell}</g>;
                  return (
                    <ChartMark
                      key={column}
                      label={t("dashboards_page.a11y.matrix_cell", {
                        region: regionLabel,
                        lineage: isTotal ? t("dashboards_page.region_matrix.total") : column,
                        count: value,
                      })}
                      onActivate={() =>
                        isTotal
                          ? setDimensions({ region: isSelected ? [] : [code], lineage: [] })
                          : setDimensions(
                              isSelected
                                ? { region: [], lineage: [] }
                                : { region: [code], lineage: [column] }
                            )
                      }
                      tooltip={{
                        title: isTotal ? regionLabel : `${regionLabel} · ${column}`,
                        rows: [[String(value), t("dashboards_page.tooltip.with_other_filters")]],
                        footer: isSelected
                          ? t("dashboards_page.tooltip.click_to_remove")
                          : t("dashboards_page.tooltip.click_to_filter_cell"),
                      }}
                    >
                      <rect
                        className={FOCUS_RING_CLASS}
                        x={x - 1}
                        y={y - 2}
                        width={cellWidth + 2}
                        height={ROW_HEIGHT + 2}
                        rx={4}
                      />
                      {cell}
                    </ChartMark>
                  );
                })}
              </g>
            );
          })}
        </svg>
      ) : null}
      <p className="mt-1 text-xs text-muted-foreground">
        {t("dashboards_page.region_matrix.note")}
      </p>
    </div>
  );
}
