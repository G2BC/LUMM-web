import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router";
import { snapshotKeys } from "@/api/query-keys";
import { fetchSnapshotData, type SnapshotLang, type SnapshotPayload } from "@/api/snapshot";
import { getCountryName } from "@/lib/country-names";
import { AND_DIMS, DEFAULT_LAYOUT, DIM_ORDER, NONE, SNAPSHOT_STALE_TIME_MS } from "./constants";
import type { DashboardContextValue } from "./dashboard-context";
import { downloadFile } from "./export";
import type {
  ChartLayoutItem,
  DashboardLayout,
  DimKey,
  Filters,
  IndexedSpecies,
  ViewKey,
} from "./types";
import {
  buildExportRows,
  emptyFilters,
  indexSpecies,
  normalizeSnapshot,
  passes,
  splitLumValue,
  toCsv,
  todayStamp,
} from "./utils";

/** Portuguese slugs for the `visao` search param (project convention for URLs). */
const VIEW_SLUGS: Record<ViewKey, string> = {
  crossfilter: "filtros-cruzados",
  taxonomy: "taxonomia",
  biogeography: "biogeografia",
};

/** Dimensions whose values come localized from the snapshot; cleared when the language changes. */
const LOCALIZED_DIMS: DimKey[] = ["biome", "substrate", "lifestyle"];

const SOURCE = "LUMM — Luminescent Mushrooms Database (https://lumm.uneb.br)";

/** Stable reference, so TanStack Query memoizes the normalized data between renders. */
function selectDashboardData(payload: SnapshotPayload) {
  const species = indexSpecies(normalizeSnapshot(payload));
  const regionNames = new Map<string, string>();
  for (const s of species)
    for (const region of s.regions) regionNames.set(region.code, region.label);
  return {
    meta: {
      version: payload.version,
      generatedAt: payload.generated_at,
      total: payload.total_records,
    },
    species,
    regionNames,
  };
}

function viewFromSlug(slug: string | null): ViewKey {
  const match = (Object.keys(VIEW_SLUGS) as ViewKey[]).find((view) => VIEW_SLUGS[view] === slug);
  return match ?? "crossfilter";
}

export function useDashboardsPage() {
  const { t } = useTranslation();
  const { lang: langParam } = useParams<{ lang: string }>();
  const lang: SnapshotLang = langParam === "pt" ? "pt" : "en";
  const [searchParams, setSearchParams] = useSearchParams();
  const view = viewFromSlug(searchParams.get("visao"));

  const query = useQuery({
    queryKey: snapshotKeys.data(lang),
    queryFn: ({ signal }) => fetchSnapshotData(lang, signal),
    staleTime: SNAPSHOT_STALE_TIME_MS,
    select: selectDashboardData,
  });

  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [filtersLang, setFiltersLang] = useState(lang);
  const [layout, setLayout] = useState<DashboardLayout>(DEFAULT_LAYOUT);
  const [openedId, setOpenedId] = useState<number | null>(null);

  // Habitat values are localized strings: a selection made in one language matches nothing in
  // the other, so it is dropped when the language changes (adjusting state during render).
  if (filtersLang !== lang) {
    setFiltersLang(lang);
    setFilters((current) => ({
      ...current,
      ...Object.fromEntries(LOCALIZED_DIMS.map((dim) => [dim, []])),
    }));
  }

  const species = useMemo(() => query.data?.species ?? [], [query.data]);
  const filtered = useMemo(() => species.filter((s) => passes(s, filters)), [species, filters]);
  const openedSpecies = species.find((s) => s.id === openedId) ?? null;

  const setView = useCallback(
    (next: ViewKey) => {
      setSearchParams(
        (params) => {
          const updated = new URLSearchParams(params);
          updated.set("visao", VIEW_SLUGS[next]);
          return updated;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const toggle = useCallback((dim: DimKey, value: string) => {
    setFilters((current) => ({
      ...current,
      [dim]: current[dim].includes(value)
        ? current[dim].filter((v) => v !== value)
        : [...current[dim], value],
    }));
  }, []);

  const setDimensions = useCallback((patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }));
  }, []);

  const clearFilters = useCallback(() => setFilters(emptyFilters()), []);

  const regionName = useCallback(
    (code: string) => query.data?.regionNames.get(code) ?? code,
    [query.data]
  );

  const formatValue = useCallback(
    (dim: DimKey, value: string): string => {
      if (value === NONE) {
        if (dim === "section") return t("dashboards_page.no_section");
        if (dim === "decade") return t("dashboards_page.no_date");
        return t("dashboards_page.no_record");
      }
      switch (dim) {
        case "lum": {
          const [part, state] = splitLumValue(value);
          return `${t(`dashboards_page.parts.${part}`)}: ${t(`dashboards_page.lum_states.${state}`)}`;
        }
        case "region":
          return t(`dashboards_page.regions_short.${value}`, { defaultValue: regionName(value) });
        case "decade":
          return t("dashboards_page.decade_value", { decade: value });
        case "country":
          return getCountryName(value, lang);
        default:
          return value;
      }
    },
    [t, lang, regionName]
  );

  const describeFilters = useCallback((): string => {
    const parts = DIM_ORDER.filter((dim) => filters[dim].length).map((dim) => {
      const separator = AND_DIMS.includes(dim) ? " + " : " / ";
      const values = filters[dim].map((value) => formatValue(dim, value)).join(separator);
      return `${t(`dashboards_page.dims.${dim}`)}: ${values}`;
    });
    return parts.length
      ? t("dashboards_page.filters_caption", { filters: parts.join("; ") })
      : t("dashboards_page.no_filters_caption");
  }, [filters, formatValue, t]);

  const dashboard = useMemo<DashboardContextValue | null>(() => {
    if (!query.data) return null;
    return {
      lang,
      meta: query.data.meta,
      species,
      filtered,
      filters,
      toggle,
      setDimensions,
      formatValue,
      regionName,
      describeFilters,
      openSpecies: (s: IndexedSpecies) => setOpenedId(s.id),
    };
  }, [
    query.data,
    lang,
    species,
    filtered,
    filters,
    toggle,
    setDimensions,
    formatValue,
    regionName,
    describeFilters,
  ]);

  function exportFileName(extension: "csv" | "json") {
    return `lumm_v${query.data?.meta.version ?? 0}_dashboards_${todayStamp()}.${extension}`;
  }

  function exportCsv() {
    downloadFile(
      exportFileName("csv"),
      toCsv(buildExportRows(filtered, lang)),
      "text/csv;charset=utf-8"
    );
  }

  function exportJson() {
    const payload = {
      source: SOURCE,
      snapshot_version: query.data?.meta.version ?? null,
      snapshot_generated_at: query.data?.meta.generatedAt ?? null,
      exported_at: new Date().toISOString(),
      filters_description: describeFilters(),
      filters: Object.fromEntries(DIM_ORDER.map((dim) => [dim, filters[dim]])),
      total: filtered.length,
      species: buildExportRows(filtered, lang),
    };
    downloadFile(
      exportFileName("json"),
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8"
    );
  }

  function updateViewLayout(items: ChartLayoutItem[]) {
    setLayout((current) => ({ ...current, [view]: items }));
  }

  function resetViewLayout() {
    setLayout((current) => ({ ...current, [view]: DEFAULT_LAYOUT[view] }));
  }

  return {
    isLoading: query.isLoading,
    isError: query.isError,
    retry: () => void query.refetch(),
    dashboard,
    view,
    setView,
    layout,
    updateViewLayout,
    resetViewLayout,
    openedSpecies,
    closeSpecies: () => setOpenedId(null),
    clearFilters,
    exportCsv,
    exportJson,
  };
}
