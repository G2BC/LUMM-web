import { AlertTriangle, Database } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartGrid } from "./components/chart-grid";
import { ChartTooltipProvider } from "./components/chart-tooltip";
import { CustomizePopover } from "./components/customize-popover";
import { FilterBar } from "./components/filter-bar";
import { SpeciesSheet } from "./components/species-sheet";
import { SpeciesTable } from "./components/species-table";
import { VIEWS } from "./constants";
import { DashboardContext } from "./dashboard-context";
import { type ChartMode, ChartModeContext } from "./theme";
import type { ViewKey } from "./types";
import { useDashboardsPage } from "./useDashboardsPage";

interface DashboardsSectionProps {
  /** Chart colors for the surface the section renders on (the public pages are dark). */
  mode: ChartMode;
}

/** Research dashboards (LUMM-61), the public "Explorar" page. */
export default function DashboardsSection({ mode }: DashboardsSectionProps) {
  const { t, i18n } = useTranslation();
  const page = useDashboardsPage();
  const meta = page.dashboard?.meta;

  return (
    <ChartModeContext.Provider value={mode}>
      <section
        id="dashboards"
        aria-labelledby="dashboards-title"
        className="scroll-mt-24 space-y-6"
      >
        <header className="space-y-2">
          <h1
            id="dashboards-title"
            className="text-[34px] xl:text-[50px] font-bold leading-[38px] xl:leading-[54px] text-white"
          >
            {t("dashboards_page.title")}
          </h1>
          <p className="max-w-3xl text-muted-foreground">{t("dashboards_page.description")}</p>
          {meta ? (
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {t("dashboards_page.data_source", {
                version: meta.version,
                date: new Date(meta.generatedAt).toLocaleDateString(i18n.language),
                total: meta.total,
              })}
            </p>
          ) : null}
        </header>

        {page.isLoading ? (
          <div className="space-y-4" aria-busy="true" aria-live="polite">
            <span className="sr-only">{t("dashboards_page.loading")}</span>
            <Skeleton className="h-9 w-80" />
            <Skeleton className="h-24 w-full" />
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        ) : page.isError || !page.dashboard ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 p-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
              <div className="flex-1">
                <p className="font-medium text-foreground">{t("dashboards_page.error_title")}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {t("dashboards_page.error_text")}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={page.retry}>
                {t("dashboards_page.retry")}
              </Button>
            </div>
          </div>
        ) : (
          <DashboardContext.Provider value={page.dashboard}>
            <ChartTooltipProvider>
              <Tabs
                value={page.view}
                onValueChange={(value) => page.setView(value as ViewKey)}
                className="gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList className="h-auto flex-wrap">
                    {VIEWS.map((view) => (
                      <TabsTrigger key={view} value={view} className="px-3">
                        {t(`dashboards_page.views.${view}.label`)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  <CustomizePopover
                    items={page.layout[page.view]}
                    onChange={page.updateViewLayout}
                    onReset={page.resetViewLayout}
                  />
                </div>

                <FilterBar
                  onClear={page.clearFilters}
                  onExportCsv={page.exportCsv}
                  onExportJson={page.exportJson}
                />

                {VIEWS.map((view) => (
                  <TabsContent key={view} value={view} className="space-y-4">
                    <p className="max-w-3xl text-sm text-muted-foreground">
                      {t(`dashboards_page.views.${view}.lede`)}
                    </p>
                    <ChartGrid items={page.layout[view]} />
                  </TabsContent>
                ))}
              </Tabs>

              <SpeciesTable />
              <SpeciesSheet species={page.openedSpecies} onClose={page.closeSpecies} />
            </ChartTooltipProvider>
          </DashboardContext.Provider>
        )}
      </section>
    </ChartModeContext.Provider>
  );
}
