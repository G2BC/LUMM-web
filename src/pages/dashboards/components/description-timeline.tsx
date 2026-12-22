import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { LINEAGE_ORDER } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import type { IndexedSpecies } from "../types";
import { lineageColor, niceTicks, passes } from "../utils";
import { useChartPalette } from "../theme";
import { ChartMark } from "./chart-mark";

const RADIUS = 4.5;
const LABEL_WIDTH = 96;
const AXIS = 24;
const ROW_PAD = 8;

function timeScale(minYear: number, maxYear: number, plotWidth: number) {
  return (year: number) =>
    LABEL_WIDTH + RADIUS + ((year - minYear) / Math.max(1, maxYear - minYear)) * plotWidth;
}

interface PlacedDot {
  species: IndexedSpecies;
  x: number;
  dy: number;
}

/**
 * Places every dated species once (positions do not move when filters change), dodging dots of
 * the same lineage vertically so close years do not hide each other.
 */
function dodge(items: IndexedSpecies[], xOf: (_year: number) => number): PlacedDot[] {
  const placed: PlacedDot[] = [];
  const step = RADIUS * 2 + 1;
  for (const species of [...items].sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || a.id - b.id)) {
    const x = xOf(species.year ?? 0);
    for (let k = 0; ; k += 1) {
      const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
      const collides = placed.some((p) => Math.abs(p.x - x) < step && Math.abs(p.dy - dy) < step);
      if (!collides) {
        placed.push({ species, x, dy });
        break;
      }
    }
  }
  return placed;
}

export function DescriptionTimeline() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { species, filters, filtered, openSpecies } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();

  const plotWidth = Math.max(0, width - LABEL_WIDTH - RADIUS * 2);

  // Layout depends only on the data and the width, so dots stay put while filters change.
  const { dated, minYear, maxYear, rows } = useMemo(() => {
    const withYear = species.filter((s) => s.year !== null);
    const years = withYear.map((s) => s.year ?? 0);
    const first = years.length ? Math.floor(Math.min(...years) / 10) * 10 : 0;
    const last = years.length ? Math.ceil((Math.max(...years) + 1) / 10) * 10 : 10;
    const scale = timeScale(first, last, plotWidth);
    const lineages = [...new Set(withYear.map((s) => s.lineage))].sort(
      (a, b) =>
        (LINEAGE_ORDER.indexOf(a) + 1 || 99) - (LINEAGE_ORDER.indexOf(b) + 1 || 99) ||
        a.localeCompare(b)
    );
    return {
      dated: withYear,
      minYear: first,
      maxYear: last,
      rows: lineages.map((lineage) => {
        const dots = dodge(
          withYear.filter((s) => s.lineage === lineage),
          scale
        );
        const spread = Math.max(0, ...dots.map((d) => Math.abs(d.dy)));
        return { lineage, dots, half: spread + RADIUS + ROW_PAD };
      }),
    };
  }, [species, plotWidth]);

  let cursor = 0;
  const layout = rows.map((row) => {
    const center = cursor + row.half;
    cursor += row.half * 2;
    return { ...row, center };
  });
  const height = cursor + AXIS;
  const xOf = timeScale(minYear, maxYear, plotWidth);
  const offsets = niceTicks(maxYear - minYear, width < 520 ? 4 : 8);
  const tickStep = offsets[1] ?? 10;
  const ticks: number[] = [];
  for (let year = Math.ceil(minYear / tickStep) * tickStep; year <= maxYear; year += tickStep) {
    ticks.push(year);
  }
  const undated = filtered.filter((s) => s.year === null).length;

  return (
    <div ref={ref} className="w-full">
      {width > 0 && dated.length ? (
        <svg
          data-chart-svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block"
        >
          {ticks.map((year) => (
            <g key={year}>
              <line x1={xOf(year)} x2={xOf(year)} y1={0} y2={cursor} stroke={palette.gridFaint} />
              <text
                x={xOf(year)}
                y={height - 8}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {year}
              </text>
            </g>
          ))}
          {layout.map((row) => (
            <g key={row.lineage}>
              <line
                x1={LABEL_WIDTH}
                x2={width}
                y1={row.center}
                y2={row.center}
                stroke={palette.grid}
              />
              <text x={0} y={row.center + 4} className="fill-foreground text-xs font-medium">
                {row.lineage}
              </text>
              {row.dots.map(({ species: s, x, dy }) => {
                const active = passes(s, filters);
                if (!active) {
                  return (
                    <circle
                      key={s.id}
                      cx={x}
                      cy={row.center + dy}
                      r={RADIUS - 1}
                      fill={palette.ghost}
                    />
                  );
                }
                return (
                  <ChartMark
                    key={s.id}
                    focusable={false}
                    label={t("dashboards_page.a11y.open_species", { name: s.name })}
                    onActivate={() => openSpecies(s)}
                    tooltip={{
                      title: s.name,
                      italic: true,
                      rows: [
                        [String(s.year), t("dashboards_page.table.year")],
                        [s.lineage, t("dashboards_page.dims.lineage")],
                        ...(s.authors
                          ? ([[s.authors, t("dashboards_page.table.authors")]] as [
                              string,
                              string,
                            ][])
                          : []),
                      ],
                      footer: t("dashboards_page.tooltip.click_to_open"),
                    }}
                  >
                    <circle
                      className="transition-[r] group-hover:stroke-foreground"
                      cx={x}
                      cy={row.center + dy}
                      r={RADIUS}
                      fill={lineageColor(palette, s.lineage)}
                      stroke={palette.surface}
                      strokeWidth={1}
                    />
                  </ChartMark>
                );
              })}
            </g>
          ))}
        </svg>
      ) : null}
      {undated ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("dashboards_page.timeline.undated_note", { count: undated })}
        </p>
      ) : null}
    </div>
  );
}
