import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDashboard } from "../dashboard-context";
import { buildStandaloneSvg, downloadFile, slugify, svgToPngBlob } from "../export";
import { ChartModeContext, useChartMode } from "../theme";
import { todayStamp } from "../utils";

interface ChartCardProps {
  title: string;
  subtitle: string;
  className?: string;
  children: ReactNode;
}

export function ChartCard({ title, subtitle, className, children }: ChartCardProps) {
  const { t, i18n } = useTranslation();
  const { meta, describeFilters } = useDashboard();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [exportError, setExportError] = useState(false);
  const mode = useChartMode();
  /** Renders the chart in light colors while an export reads its styles (see `figure`). */
  const [exportingLight, setExportingLight] = useState(false);

  const generatedAt = new Date(meta.generatedAt).toLocaleDateString(i18n.language);
  const filtersText = describeFilters();
  const source = t("dashboards_page.figure_source", { version: meta.version, date: generatedAt });

  /**
   * Exported figures are always light (for papers and slides), even on the dark public page. The
   * chart is re-rendered in light colors synchronously, its computed styles are copied, and it is
   * switched back in the same task, so the browser never paints the light version.
   */
  function figure() {
    if (!bodyRef.current) return null;
    const swap = mode !== "light";
    if (swap) flushSync(() => setExportingLight(true));
    try {
      return buildStandaloneSvg(
        bodyRef.current,
        title,
        subtitle,
        filtersText,
        `${source} · ${t("dashboards_page.exported_on", { date: todayStamp() })}`
      );
    } finally {
      if (swap) flushSync(() => setExportingLight(false));
    }
  }

  const filename = (extension: string) => `lumm_${slugify(title)}_${todayStamp()}.${extension}`;

  function exportSvg() {
    const svg = figure();
    if (!svg) return;
    downloadFile(filename("svg"), svg.markup, "image/svg+xml;charset=utf-8");
  }

  async function exportPng() {
    const svg = figure();
    if (!svg) return;
    try {
      setExportError(false);
      downloadFile(filename("png"), await svgToPngBlob(svg), "image/png");
    } catch {
      setExportError(true);
    }
  }

  return (
    <section
      aria-label={title}
      className={cn("flex min-w-0 flex-col rounded-lg border border-border bg-card p-4", className)}
    >
      <header className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={exportSvg}
            aria-label={t("dashboards_page.export_figure", { format: "SVG", title })}
          >
            <Download className="h-3.5 w-3.5" aria-hidden />
            SVG
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => void exportPng()}
            aria-label={t("dashboards_page.export_figure", { format: "PNG", title })}
          >
            <Download className="h-3.5 w-3.5" aria-hidden />
            PNG
          </Button>
        </div>
      </header>
      <div ref={bodyRef} className={cn("min-w-0 flex-1", exportingLight && "chart-theme-light")}>
        <ChartModeContext.Provider value={exportingLight ? "light" : mode}>
          {children}
        </ChartModeContext.Provider>
      </div>
      {exportError ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {t("dashboards_page.export_error")}
        </p>
      ) : null}
    </section>
  );
}
