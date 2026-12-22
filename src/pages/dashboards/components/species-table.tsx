import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { LUM_PARTS } from "../constants";
import { useDashboard } from "../dashboard-context";
import type { IndexedSpecies } from "../types";
import { lineageColor } from "../utils";
import { useChartPalette } from "../theme";

type SortKey = "name" | "lineage" | "family" | "section" | "year" | "country" | "luminescent";

const PAGE_SIZE = 25;

const luminescentCount = (s: IndexedSpecies) => LUM_PARTS.filter((p) => s.lum[p] === true).length;

const SORT_VALUE: Record<SortKey, (_s: IndexedSpecies) => string | number | null> = {
  name: (s) => s.name,
  lineage: (s) => s.lineage,
  family: (s) => s.family,
  section: (s) => s.section,
  year: (s) => s.year,
  country: (s) => s.typeCountry,
  luminescent: luminescentCount,
};

export function SpeciesTable() {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { filtered, openSpecies, formatValue } = useDashboard();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "name", dir: 1 });
  const [limit, setLimit] = useState(PAGE_SIZE);

  const rows = [...filtered].sort((a, b) => {
    const va = SORT_VALUE[sort.key](a);
    const vb = SORT_VALUE[sort.key](b);
    // Missing values always last, whatever the direction.
    if (va === null || va === "") return vb === null || vb === "" ? 0 : 1;
    if (vb === null || vb === "") return -1;
    const order =
      typeof va === "number" ? va - (vb as number) : String(va).localeCompare(String(vb));
    return order * sort.dir || a.name.localeCompare(b.name);
  });

  function header(key: SortKey, className?: string) {
    const active = sort.key === key;
    const Icon = active ? (sort.dir === 1 ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <th
        scope="col"
        className={className}
        aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
      >
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 font-semibold hover:bg-muted"
          onClick={() =>
            setSort((current) => ({
              key,
              dir: current.key === key ? ((current.dir * -1) as 1 | -1) : 1,
            }))
          }
        >
          {t(`dashboards_page.table.${key}`)}
          <Icon className="h-3 w-3 text-muted-foreground/70" aria-hidden />
        </button>
      </th>
    );
  }

  return (
    <section
      aria-labelledby="dashboards-table-title"
      className="rounded-lg border border-border bg-card p-4"
    >
      <h3 id="dashboards-table-title" className="text-base font-semibold text-foreground">
        {t("dashboards_page.table.title", { count: filtered.length })}
      </h3>
      <p className="mb-3 text-xs text-muted-foreground">{t("dashboards_page.table.subtitle")}</p>
      <div className="overflow-x-auto [contain:inline-size]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              {header("name")}
              {header("lineage")}
              {header("family")}
              {header("section")}
              {header("year", "text-right")}
              {header("country")}
              {header("luminescent", "text-right")}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((s) => (
              <tr key={s.id} className="border-b border-border/60 hover:bg-muted/60">
                <td className="py-1.5 pr-2">
                  <button
                    type="button"
                    className="rounded px-1 text-left font-medium text-foreground italic hover:underline focus-visible:ring-2 focus-visible:ring-lumm-link focus-visible:outline-none"
                    onClick={() => openSpecies(s)}
                  >
                    {s.name}
                  </button>
                </td>
                <td className="py-1.5 pr-2 whitespace-nowrap">
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ background: lineageColor(palette, s.lineage) }}
                    aria-hidden
                  />
                  {formatValue("lineage", s.lineage)}
                </td>
                <td className="py-1.5 pr-2 text-foreground/80">{s.family ?? "—"}</td>
                <td className="py-1.5 pr-2 text-foreground/80">
                  {s.section ? <span className="italic">{s.section}</span> : "—"}
                </td>
                <td className="py-1.5 pr-2 text-right text-foreground/80 tabular-nums">
                  {s.year ?? "—"}
                </td>
                <td className="py-1.5 pr-2 text-foreground/80">
                  {s.typeCountry ? formatValue("country", s.typeCountry) : "—"}
                </td>
                <td className="py-1.5 text-right text-foreground/80 tabular-nums">
                  {luminescentCount(s)}/{LUM_PARTS.length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > limit ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => setLimit((value) => value + PAGE_SIZE)}
        >
          {t("dashboards_page.table.show_more", { shown: limit, total: rows.length })}
        </Button>
      ) : null}
      {!rows.length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t("dashboards_page.empty")}
        </p>
      ) : null}
    </section>
  );
}
