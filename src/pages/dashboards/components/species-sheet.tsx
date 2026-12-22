import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { LUM_PARTS } from "../constants";
import { useDashboard } from "../dashboard-context";
import type { IndexedSpecies, LumState } from "../types";
import { lineageColor, lumState } from "../utils";
import { useChartPalette } from "../theme";

const STATE_CLASS: Record<LumState, string> = {
  yes: "border-transparent bg-[#118A2A] text-white",
  no: "border-transparent bg-muted-foreground/40 text-foreground",
  unknown: "border-border bg-muted/50 text-muted-foreground",
};

interface SpeciesSheetProps {
  species: IndexedSpecies | null;
  onClose: () => void;
}

export function SpeciesSheet({ species: current, onClose }: SpeciesSheetProps) {
  const palette = useChartPalette();
  const { t } = useTranslation();
  const { lang, setDimensions, formatValue, regionName } = useDashboard();
  // Keep rendering the last record while the sheet animates closed: the dialog needs its title.
  const [species, setSpecies] = useState(current);
  if (current && current !== species) setSpecies(current);

  return (
    <Sheet open={current !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {species ? (
          <>
            <SheetHeader className="border-b border-border/60">
              <SheetTitle className="pr-8 text-xl italic">{species.name}</SheetTitle>
              <SheetDescription>
                {[species.authors, species.year].filter(Boolean).join(", ") ||
                  t("dashboards_page.no_record")}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 px-4 pb-6 text-sm">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt className="text-muted-foreground">{t("dashboards_page.dims.lineage")}</dt>
                <dd className="flex items-center gap-1.5 text-foreground">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: lineageColor(palette, species.lineage) }}
                    aria-hidden
                  />
                  {formatValue("lineage", species.lineage)}
                </dd>
                <dt className="text-muted-foreground">{t("dashboards_page.table.family")}</dt>
                <dd className="text-foreground">{species.family ?? "—"}</dd>
                <dt className="text-muted-foreground">{t("dashboards_page.dims.genus")}</dt>
                <dd className="text-foreground italic">{species.genus}</dd>
                <dt className="text-muted-foreground">{t("dashboards_page.dims.section")}</dt>
                <dd className="text-foreground">
                  {species.section ? <span className="italic">{species.section}</span> : "—"}
                </dd>
                <dt className="text-muted-foreground">{t("dashboards_page.table.order")}</dt>
                <dd className="text-foreground">{species.order ?? "—"}</dd>
                <dt className="text-muted-foreground">{t("dashboards_page.dims.country")}</dt>
                <dd className="text-foreground">
                  {species.typeCountry ? formatValue("country", species.typeCountry) : "—"}
                </dd>
              </dl>

              <section aria-labelledby="sheet-lum-title">
                <h4 id="sheet-lum-title" className="mb-2 font-semibold text-foreground">
                  {t("dashboards_page.sheet.anatomy")}
                </h4>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LUM_PARTS.map((part) => {
                    const state = lumState(species.lum[part]);
                    return (
                      <li
                        key={part}
                        className={`rounded-md border px-2 py-1.5 text-xs ${STATE_CLASS[state]}`}
                      >
                        <span className="block font-semibold">
                          {t(`dashboards_page.parts.${part}`)}
                        </span>
                        {t(`dashboards_page.lum_states.${state}`)}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("dashboards_page.sheet.unknown_note")}
                </p>
              </section>

              <section aria-labelledby="sheet-regions-title">
                <h4 id="sheet-regions-title" className="mb-1 font-semibold text-foreground">
                  {t("dashboards_page.dims.region")}
                </h4>
                {species.regions.length ? (
                  <ul className="space-y-0.5 text-foreground/80">
                    {species.regions.map((region) => (
                      <li key={region.code}>
                        <span className="mr-1.5 font-mono text-xs text-muted-foreground">
                          {region.code}
                        </span>
                        {regionName(region.code)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">{t("dashboards_page.no_record")}</p>
                )}
              </section>

              <section aria-labelledby="sheet-habitat-title">
                <h4 id="sheet-habitat-title" className="mb-1 font-semibold text-foreground">
                  {t("dashboards_page.sheet.habitat")}
                </h4>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-foreground/80">
                  {(
                    [
                      ["biome", species.biomes],
                      ["substrate", species.substrates],
                      ["lifestyle", species.lifestyles],
                    ] as const
                  ).map(([dim, values]) => (
                    <div key={dim} className="contents">
                      <dt className="text-muted-foreground">{t(`dashboards_page.dims.${dim}`)}</dt>
                      <dd>{values.length ? values.join(", ") : "—"}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section aria-labelledby="sheet-ids-title">
                <h4 id="sheet-ids-title" className="mb-1 font-semibold text-foreground">
                  {t("dashboards_page.sheet.external_ids")}
                </h4>
                <ul className="space-y-1 text-foreground/80">
                  {species.ids.inaturalist ? (
                    <li>
                      <a
                        className="inline-flex items-center gap-1 text-lumm-link hover:underline"
                        href={`https://www.inaturalist.org/taxa/${encodeURIComponent(species.ids.inaturalist)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        iNaturalist {species.ids.inaturalist}
                        <ExternalLink className="h-3 w-3" aria-hidden />
                        <span className="sr-only">{t("dashboards_page.sheet.new_tab")}</span>
                      </a>
                    </li>
                  ) : null}
                  {species.ids.ncbi ? (
                    <li>
                      <a
                        className="inline-flex items-center gap-1 text-lumm-link hover:underline"
                        href={`https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=${encodeURIComponent(species.ids.ncbi)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        NCBI Taxonomy {species.ids.ncbi}
                        <ExternalLink className="h-3 w-3" aria-hidden />
                        <span className="sr-only">{t("dashboards_page.sheet.new_tab")}</span>
                      </a>
                    </li>
                  ) : null}
                  {species.ids.mycobank ? <li>MycoBank # {species.ids.mycobank}</li> : null}
                  {species.ids.unite ? <li>UNITE {species.ids.unite}</li> : null}
                  {!species.ids.inaturalist &&
                  !species.ids.ncbi &&
                  !species.ids.mycobank &&
                  !species.ids.unite ? (
                    <li className="text-muted-foreground">{t("dashboards_page.no_record")}</li>
                  ) : null}
                </ul>
              </section>

              <div className="flex flex-wrap gap-2 border-t border-border/60 pt-4">
                <Button asChild size="sm" className="bg-[#118A2A] hover:bg-[#0E7323]">
                  <Link to={`/${lang}/especie/${species.id}`}>
                    {t("dashboards_page.sheet.open_page")}
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDimensions({ genus: [species.genus] });
                    onClose();
                  }}
                >
                  {t("dashboards_page.sheet.filter_genus")}{" "}
                  <span className="italic">{species.genus}</span>
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
