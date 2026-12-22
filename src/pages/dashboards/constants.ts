import type { ChartId, DashboardLayout, DimKey, LumPart, LumState, ViewKey } from "./types";

/** Sentinel for "no value recorded" inside a dimension. */
export const NONE = "__none__";

/** The five bioluminescent lineages, in a fixed order so each keeps its color. */
export const LINEAGE_ORDER = ["Mycenoid", "Omphalotus", "Armillaria", "Lucentipes", "Eoscyphella"];

/** Bioluminescent Anatomy: six structures, each Yes / No / Unknown (Guidance page, section 2). */
export const LUM_PARTS: LumPart[] = [
  "mycelium",
  "basidiome",
  "pileus",
  "lamellae",
  "stipe",
  "spores",
];
export const LUM_STATES: LumState[] = ["yes", "no", "unknown"];

/** Dimensions combined with AND inside the same chart; all others combine with OR. */
export const AND_DIMS: DimKey[] = ["lum"];

export const DIM_ORDER: DimKey[] = [
  "lineage",
  "lum",
  "region",
  "section",
  "decade",
  "country",
  "genus",
  "biome",
  "substrate",
  "lifestyle",
];

export const VIEWS: ViewKey[] = ["crossfilter", "taxonomy", "biogeography"];

export const DEFAULT_LAYOUT: DashboardLayout = {
  crossfilter: [
    { id: "lineage", visible: true },
    { id: "region", visible: true },
    { id: "luminescence", visible: true },
    { id: "decade", visible: true },
    { id: "section", visible: true },
    { id: "country", visible: true },
  ],
  taxonomy: [
    { id: "tree", visible: true },
    { id: "genusHeatmap", visible: true },
    { id: "timeline", visible: true },
  ],
  biogeography: [
    { id: "regionMatrix", visible: true },
    { id: "countryTop", visible: true },
    { id: "habitat", visible: true },
    { id: "completeness", visible: true },
  ],
};

/** Charts that take the full grid width on desktop. */
export const FULL_WIDTH_CHARTS: ChartId[] = [
  "luminescence",
  "decade",
  "tree",
  "genusHeatmap",
  "timeline",
];

/** The snapshot changes only when LUMM-server regenerates it; avoid refetching ~300 KB often. */
export const SNAPSHOT_STALE_TIME_MS = 30 * 60 * 1000;
