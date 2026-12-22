export type LumPart = "mycelium" | "basidiome" | "pileus" | "lamellae" | "stipe" | "spores";
export type LumState = "yes" | "no" | "unknown";

export interface DashboardRegion {
  code: string;
  label: string;
}

/** One species, normalized from the localized public snapshot. */
export interface DashboardSpecies {
  id: number;
  name: string;
  lineage: string;
  family: string | null;
  genus: string;
  group: string | null;
  section: string | null;
  order: string | null;
  typeCountry: string | null;
  year: number | null;
  authors: string | null;
  lum: Record<LumPart, boolean | null>;
  regions: DashboardRegion[];
  biomes: string[];
  substrates: string[];
  lifestyles: string[];
  growthForms: string[];
  conservationStatus: string | null;
  edible: boolean | null;
  ids: {
    mycobank: string | null;
    ncbi: string | null;
    inaturalist: string | null;
    unite: string | null;
  };
}

export type DimKey =
  | "lineage"
  | "lum"
  | "region"
  | "section"
  | "decade"
  | "country"
  | "genus"
  | "biome"
  | "substrate"
  | "lifestyle";

export type Filters = Record<DimKey, string[]>;

/** Species plus the precomputed filter values of every dimension. */
export interface IndexedSpecies extends DashboardSpecies {
  dims: Record<DimKey, string[]>;
}

export type ViewKey = "crossfilter" | "taxonomy" | "biogeography";

export type ChartId =
  | "lineage"
  | "luminescence"
  | "decade"
  | "region"
  | "section"
  | "country"
  | "tree"
  | "genusHeatmap"
  | "timeline"
  | "regionMatrix"
  | "countryTop"
  | "habitat"
  | "completeness";

export interface ChartLayoutItem {
  id: ChartId;
  visible: boolean;
}

export type DashboardLayout = Record<ViewKey, ChartLayoutItem[]>;

export interface DashboardMeta {
  version: number;
  generatedAt: string;
  total: number;
}
