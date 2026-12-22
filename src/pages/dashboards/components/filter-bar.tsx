import { FileJson, FileSpreadsheet, RotateCcw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { DIM_ORDER, NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import { hasAnyFilter } from "../utils";

interface FilterBarProps {
  onClear: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

export function FilterBar({ onClear, onExportCsv, onExportJson }: FilterBarProps) {
  const { t } = useTranslation();
  const { species, filtered, filters, toggle, formatValue } = useDashboard();

  const stats = [
    { key: "species", value: filtered.length, of: species.length },
    { key: "genera", value: new Set(filtered.map((s) => s.genus)).size },
    {
      key: "type_countries",
      value: new Set(filtered.map((s) => s.typeCountry).filter(Boolean)).size,
    },
    {
      key: "regions",
      value: new Set(filtered.flatMap((s) => s.dims.region).filter((code) => code !== NONE)).size,
    },
  ];
  const active = DIM_ORDER.flatMap((dim) => filters[dim].map((value) => ({ dim, value })));

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-6 gap-y-2" aria-live="polite">
          {stats.map((stat) => (
            <li key={stat.key} className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold text-foreground tabular-nums">
                {stat.value}
              </span>
              <span className="text-sm text-muted-foreground">
                {stat.of !== undefined
                  ? t("dashboards_page.stats.species_of", { total: stat.of })
                  : t(`dashboards_page.stats.${stat.key}`)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onExportCsv}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden />
            {t("dashboards_page.export_csv")}
          </Button>
          <Button variant="outline" size="sm" onClick={onExportJson}>
            <FileJson className="h-4 w-4" aria-hidden />
            {t("dashboards_page.export_json")}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
        {active.length ? (
          <>
            <span className="text-xs font-medium text-muted-foreground">
              {t("dashboards_page.active_filters")}
            </span>
            {active.map(({ dim, value }) => {
              const label = formatValue(dim, value);
              const italic = (dim === "genus" || dim === "section") && value !== NONE;
              return (
                <span
                  key={`${dim}-${value}`}
                  className="inline-flex items-center gap-1 rounded-full border border-lumm-link/30 bg-lumm-link/10 py-0.5 pr-1 pl-2.5 text-xs text-foreground"
                >
                  <span className="text-lumm-link">{t(`dashboards_page.dims.${dim}`)}:</span>
                  <span className={italic ? "italic" : undefined}>{label}</span>
                  <button
                    type="button"
                    className="rounded-full p-0.5 hover:bg-lumm-link/20 focus-visible:ring-2 focus-visible:ring-lumm-link focus-visible:outline-none"
                    aria-label={t("dashboards_page.remove_filter", { value: label })}
                    onClick={() => toggle(dim, value)}
                  >
                    <X className="h-3 w-3" aria-hidden />
                  </button>
                </span>
              );
            })}
            {hasAnyFilter(filters) ? (
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onClear}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                {t("dashboards_page.clear_filters")}
              </Button>
            ) : null}
          </>
        ) : (
          <span className="text-xs text-muted-foreground">
            {t("dashboards_page.no_filters_hint")}
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("dashboards_page.filter_logic")}</p>
    </div>
  );
}
