import { useTranslation } from "react-i18next";
import { LUM_PARTS, NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import { useElementWidth } from "../hooks/use-element-width";
import type { IndexedSpecies } from "../types";
import { percent } from "../utils";
import { useChartPalette } from "../theme";

const ROW_HEIGHT = 22;
const GROUP_GAP = 26;

type Status = "good" | "partial" | "gap";

interface Field {
  key: string;
  has: (_s: IndexedSpecies) => boolean;
}

/** Which records count as "filled" for each field; null/empty/NONE count as missing. */
const GROUPS: { key: string; fields: Field[] }[] = [
  {
    key: "taxonomy",
    fields: [
      { key: "lineage", has: (s) => s.lineage !== NONE },
      { key: "family", has: (s) => Boolean(s.family) },
      { key: "section", has: (s) => Boolean(s.section) },
      { key: "year", has: (s) => s.year !== null },
      { key: "authors", has: (s) => Boolean(s.authors) },
    ],
  },
  {
    key: "bioluminescence",
    fields: LUM_PARTS.map((part) => ({ key: `lum_${part}`, has: (s) => s.lum[part] !== null })),
  },
  {
    key: "distribution",
    fields: [
      { key: "regions", has: (s) => s.regions.length > 0 },
      { key: "type_country", has: (s) => Boolean(s.typeCountry) },
    ],
  },
  {
    key: "habitat",
    fields: [
      { key: "biomes", has: (s) => s.biomes.length > 0 },
      { key: "substrates", has: (s) => s.substrates.length > 0 },
      { key: "lifestyles", has: (s) => s.lifestyles.length > 0 },
      { key: "growth_forms", has: (s) => s.growthForms.length > 0 },
    ],
  },
  {
    key: "conservation",
    fields: [
      { key: "conservation_status", has: (s) => Boolean(s.conservationStatus) },
      { key: "edible", has: (s) => s.edible !== null },
    ],
  },
  {
    key: "external_ids",
    fields: [
      { key: "mycobank", has: (s) => Boolean(s.ids.mycobank) },
      { key: "ncbi", has: (s) => Boolean(s.ids.ncbi) },
      { key: "inaturalist", has: (s) => Boolean(s.ids.inaturalist) },
      { key: "unite", has: (s) => Boolean(s.ids.unite) },
    ],
  },
];

/** Shape + word, never color alone. */
const STATUS_ICON: Record<Status, string> = { good: "●", partial: "◐", gap: "○" };

function statusOf(share: number): Status {
  if (share >= 75) return "good";
  if (share >= 25) return "partial";
  return "gap";
}

export function CompletenessChart() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { filtered } = useDashboard();
  const [ref, width] = useElementWidth<HTMLDivElement>();

  const total = filtered.length;
  const labelWidth = Math.min(170, Math.round(width * 0.38));
  const statusWidth = 92;
  const barX = labelWidth + 6;
  const barWidth = Math.max(40, width - barX - statusWidth - 40);

  let y = 0;
  const rows: {
    kind: "group" | "field";
    key: string;
    y: number;
    share?: number;
    count?: number;
  }[] = [];
  for (const group of GROUPS) {
    rows.push({ kind: "group", key: group.key, y: y + 14 });
    y += 20;
    for (const field of group.fields) {
      const count = filtered.filter(field.has).length;
      rows.push({ kind: "field", key: field.key, y, share: percent(count, total), count });
      y += ROW_HEIGHT;
    }
    y += GROUP_GAP - 20;
  }
  const height = y;

  return (
    <div ref={ref} className="w-full">
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(["good", "partial", "gap"] as Status[]).map((status) => (
          <span key={status} className="inline-flex items-center gap-1">
            <span aria-hidden style={{ color: palette.status[status] }}>
              {STATUS_ICON[status]}
            </span>
            {t(`dashboards_page.completeness.status.${status}`)}
            <span className="text-muted-foreground/70">
              {t(`dashboards_page.completeness.threshold.${status}`)}
            </span>
          </span>
        ))}
      </div>
      {width > 0 && total > 0 ? (
        <svg
          data-chart-svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block"
          role="img"
          aria-label={t("dashboards_page.charts.completeness.title")}
        >
          {rows.map((row) => {
            if (row.kind === "group") {
              return (
                <text
                  key={`group-${row.key}`}
                  x={0}
                  y={row.y}
                  className="fill-muted-foreground text-[11px] font-semibold uppercase"
                >
                  {t(`dashboards_page.completeness.groups.${row.key}`)}
                </text>
              );
            }
            const share = row.share ?? 0;
            const status = statusOf(share);
            return (
              <g key={row.key} transform={`translate(0,${row.y})`}>
                <title>
                  {t("dashboards_page.completeness.row_title", {
                    field: t(`dashboards_page.completeness.fields.${row.key}`),
                    count: row.count ?? 0,
                    total,
                    percent: share,
                  })}
                </title>
                <text x={8} y={ROW_HEIGHT / 2 + 3} className="fill-foreground text-xs">
                  {t(`dashboards_page.completeness.fields.${row.key}`)}
                </text>
                <rect x={barX} y={6} width={barWidth} height={9} rx={3} fill={palette.ghost} />
                <rect
                  x={barX}
                  y={6}
                  width={(share / 100) * barWidth}
                  height={9}
                  rx={3}
                  fill={palette.status[status]}
                />
                <text
                  x={barX + barWidth + 6}
                  y={ROW_HEIGHT / 2 + 3}
                  className="fill-foreground text-xs font-semibold tabular-nums"
                >
                  {share}%
                </text>
                <text
                  x={width - 2}
                  y={ROW_HEIGHT / 2 + 3}
                  textAnchor="end"
                  className="fill-foreground/80 text-[11px]"
                >
                  <tspan fill={palette.status[status]}>{STATUS_ICON[status]}</tspan>
                  {` ${t(`dashboards_page.completeness.status.${status}`)}`}
                </text>
              </g>
            );
          })}
        </svg>
      ) : null}
    </div>
  );
}
