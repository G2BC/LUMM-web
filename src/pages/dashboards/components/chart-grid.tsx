import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FULL_WIDTH_CHARTS, LINEAGE_ORDER } from "../constants";
import type { ChartId, ChartLayoutItem } from "../types";
import { lineageColor } from "../utils";
import { BarListChart } from "./bar-list-chart";
import { ChartCard } from "./chart-card";
import { CompletenessChart } from "./completeness-chart";
import { DecadeChart } from "./decade-chart";
import { DescriptionTimeline } from "./description-timeline";
import { GenusHeatmap } from "./genus-heatmap";
import { HabitatPanel } from "./habitat-panel";
import { LuminescenceChart } from "./luminescence-chart";
import { RegionMatrix } from "./region-matrix";
import { TaxonomyTree } from "./taxonomy-tree";

const CHARTS: Record<ChartId, () => ReactNode> = {
  lineage: () => <BarListChart dim="lineage" order={LINEAGE_ORDER} color={lineageColor} />,
  luminescence: () => <LuminescenceChart />,
  decade: () => <DecadeChart />,
  region: () => <BarListChart dim="region" maxLabelWidth={200} />,
  section: () => <BarListChart dim="section" italic limit={10} />,
  country: () => <BarListChart dim="country" limit={10} />,
  tree: () => <TaxonomyTree />,
  genusHeatmap: () => <GenusHeatmap />,
  timeline: () => <DescriptionTimeline />,
  regionMatrix: () => <RegionMatrix />,
  countryTop: () => <BarListChart dim="country" limit={15} />,
  habitat: () => <HabitatPanel />,
  completeness: () => <CompletenessChart />,
};

export function ChartGrid({ items }: { items: ChartLayoutItem[] }) {
  const { t } = useTranslation();
  const visible = items.filter((item) => item.visible);

  if (!visible.length) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
        {t("dashboards_page.customize.all_hidden")}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {visible.map(({ id }) => (
        <ChartCard
          key={id}
          title={t(`dashboards_page.charts.${id}.title`)}
          subtitle={t(`dashboards_page.charts.${id}.subtitle`)}
          className={FULL_WIDTH_CHARTS.includes(id) ? "md:col-span-2" : undefined}
        >
          {CHARTS[id]()}
        </ChartCard>
      ))}
    </div>
  );
}
