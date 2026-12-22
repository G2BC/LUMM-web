import { useTranslation } from "react-i18next";
import { NONE } from "../constants";
import { useDashboard } from "../dashboard-context";
import type { DimKey } from "../types";
import { BarListChart } from "./bar-list-chart";

const HABITAT_DIMS: DimKey[] = ["biome", "substrate", "lifestyle"];

/** Habitat is still sparse in the database, so the panel states its coverage up front. */
export function HabitatPanel() {
  const { t } = useTranslation();
  const { filtered } = useDashboard();

  return (
    <div className="space-y-4">
      <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-foreground">
        {t("dashboards_page.habitat.coverage", {
          biome: filtered.filter((s) => !s.dims.biome.includes(NONE)).length,
          substrate: filtered.filter((s) => !s.dims.substrate.includes(NONE)).length,
          lifestyle: filtered.filter((s) => !s.dims.lifestyle.includes(NONE)).length,
          total: filtered.length,
        })}
      </p>
      {HABITAT_DIMS.map((dim) => {
        const label = t(`dashboards_page.dims.${dim}`);
        return (
          <section key={dim} aria-label={label}>
            <h4 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {label}
            </h4>
            <BarListChart dim={dim} limit={6} exportLabel={label} />
          </section>
        );
      })}
    </div>
  );
}
