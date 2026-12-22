import type { SnapshotLang, SnapshotPayload } from "@/api/snapshot";
import { AND_DIMS, DIM_ORDER, LUM_PARTS, NONE } from "./constants";
import type { ChartPalette } from "./theme";
import type {
  DashboardRegion,
  DashboardSpecies,
  DimKey,
  Filters,
  IndexedSpecies,
  LumPart,
  LumState,
} from "./types";

/* ---------------------------------------------------------------- snapshot keys */

interface SnapshotKeys {
  name: string;
  lineage: string;
  family: string;
  group: string;
  section: string;
  typeCountry: string;
  mycobank: string;
  ncbi: string;
  inaturalist: string;
  unite: string;
  taxonomy: string;
  classification: string;
  year: string;
  authors: string;
  characteristics: string;
  anatomy: string;
  parts: Record<LumPart, string>;
  biomes: string;
  growthForms: string;
  substrates: string;
  lifestyles: string;
  conservation: string;
  edible: string;
  regions: string;
}

/** Column names written by LUMM-server `scripts/snapshot_db.py` (`_build_row_pt` / `_build_row_en`). */
const SNAPSHOT_KEYS: Record<SnapshotLang, SnapshotKeys> = {
  pt: {
    name: "Nome científico",
    lineage: "Linhagem",
    family: "Família",
    group: "Grupo",
    section: "Seção",
    typeCountry: "País do espécime tipo",
    mycobank: "MycoBank #",
    ncbi: "NCBI Taxonomy ID",
    inaturalist: "iNaturalist Taxon ID",
    unite: "Unite Taxon ID",
    taxonomy: "Taxonomia",
    classification: "Classificação",
    year: "Ano da publicação",
    authors: "Autores",
    characteristics: "Características",
    anatomy: "Anatomia bioluminescente",
    parts: {
      mycelium: "Micélio",
      basidiome: "Basidioma",
      stipe: "Estipe (Caule)",
      pileus: "Píleo (Chapéu)",
      lamellae: "Lamelas",
      spores: "Esporos",
    },
    biomes: "Biomas",
    growthForms: "Forma de crescimento",
    substrates: "Substrato",
    lifestyles: "Estilo de vida",
    conservation: "Status de conservação",
    edible: "Comestível",
    regions: "Regiões biogeográficas de ocorrência",
  },
  en: {
    name: "Scientific name",
    lineage: "Lineage",
    family: "Family",
    group: "Group",
    section: "Section",
    typeCountry: "Type specimen country",
    mycobank: "MycoBank #",
    ncbi: "NCBI Taxonomy ID",
    inaturalist: "iNaturalist Taxon ID",
    unite: "Unite Taxon ID",
    taxonomy: "Taxonomy",
    classification: "Classification",
    year: "Year of publication",
    authors: "Authors",
    characteristics: "Characteristics",
    anatomy: "Bioluminescent anatomy",
    parts: {
      mycelium: "Mycelium",
      basidiome: "Basidiome",
      stipe: "Stipe (Stem)",
      pileus: "Pileus (Cap)",
      lamellae: "Lamellae",
      spores: "Spores",
    },
    biomes: "Biomes",
    growthForms: "Growth form",
    substrates: "Substrate",
    lifestyles: "Lifestyle",
    conservation: "Conservation status",
    edible: "Edible",
    regions: "Biogeographic regions of occurrence",
  },
};

/* ---------------------------------------------------------------- normalization */

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text ? text : null;
}

function asBool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function asTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asText).filter((v): v is string => Boolean(v)) : [];
}

function firstYear(value: unknown): number | null {
  const match = asText(value)?.match(/\d{4}/);
  return match ? Number(match[0]) : null;
}

function orderFromClassification(value: unknown): string | null {
  const ranks = (asText(value) ?? "").split(",").map((rank) => rank.trim());
  return ranks.find((rank) => rank.endsWith("ales")) ?? null;
}

/** "(JP) Japão" → { code: "JP", label: "Japão" }. */
export function parseRegion(raw: string): DashboardRegion {
  const match = raw.match(/^\((\w+)\)\s*(.*)$/);
  return match ? { code: match[1], label: match[2] } : { code: raw, label: raw };
}

export function normalizeSnapshot(payload: SnapshotPayload): DashboardSpecies[] {
  const keys = SNAPSHOT_KEYS[payload.lang] ?? SNAPSHOT_KEYS.en;

  return payload.data.map((row) => {
    const taxonomy = asRecord(row[keys.taxonomy]);
    const characteristics = asRecord(row[keys.characteristics]);
    const anatomy = asRecord(characteristics[keys.anatomy]);
    const name = asText(row[keys.name]) ?? `LUMM ${row.LUMM_ID}`;

    const lum = {} as Record<LumPart, boolean | null>;
    for (const part of LUM_PARTS) lum[part] = asBool(anatomy[keys.parts[part]]);

    return {
      id: Number(row.LUMM_ID),
      name,
      lineage: asText(row[keys.lineage]) ?? NONE,
      family: asText(row[keys.family]),
      genus: name.split(/\s+/)[0],
      group: asText(row[keys.group]),
      section: asText(row[keys.section]),
      order: orderFromClassification(taxonomy[keys.classification]),
      typeCountry: asText(row[keys.typeCountry]),
      year: firstYear(taxonomy[keys.year]),
      authors: asText(taxonomy[keys.authors]),
      lum,
      regions: asTextList(characteristics[keys.regions]).map(parseRegion),
      biomes: asTextList(characteristics[keys.biomes]),
      substrates: asTextList(characteristics[keys.substrates]),
      lifestyles: asTextList(characteristics[keys.lifestyles]),
      growthForms: asTextList(characteristics[keys.growthForms]),
      conservationStatus: asText(characteristics[keys.conservation]),
      edible: asBool(characteristics[keys.edible]),
      ids: {
        mycobank: asText(row[keys.mycobank]),
        ncbi: asText(row[keys.ncbi]),
        inaturalist: asText(row[keys.inaturalist]),
        unite: asText(row[keys.unite]),
      },
    };
  });
}

/* ---------------------------------------------------------------- dimensions */

export function lumState(value: boolean | null): LumState {
  if (value === true) return "yes";
  if (value === false) return "no";
  return "unknown";
}

export const lumValue = (part: LumPart, state: LumState) => `${part}:${state}`;

export function splitLumValue(value: string): [LumPart, LumState] {
  const [part, state] = value.split(":");
  return [part as LumPart, state as LumState];
}

export function decadeOf(year: number | null): string {
  return year ? String(Math.floor(year / 10) * 10) : NONE;
}

const orNone = (values: string[]) => (values.length ? values : [NONE]);

export function indexSpecies(species: DashboardSpecies[]): IndexedSpecies[] {
  return species.map((s) => ({
    ...s,
    dims: {
      lineage: [s.lineage],
      lum: LUM_PARTS.map((part) => lumValue(part, lumState(s.lum[part]))),
      region: orNone(s.regions.map((r) => r.code)),
      section: [s.section ?? NONE],
      decade: [decadeOf(s.year)],
      country: [s.typeCountry ?? NONE],
      genus: [s.genus],
      biome: orNone(s.biomes),
      substrate: orNone(s.substrates),
      lifestyle: orNone(s.lifestyles),
    },
  }));
}

export function emptyFilters(): Filters {
  return Object.fromEntries(DIM_ORDER.map((dim) => [dim, []])) as unknown as Filters;
}

export function hasAnyFilter(filters: Filters): boolean {
  return DIM_ORDER.some((dim) => filters[dim].length > 0);
}

/**
 * Crossfilter predicate. Within one dimension values combine with OR, except AND_DIMS
 * (luminescent structures), where every selected condition must hold. `except` ignores
 * the listed dimensions, so a chart can show the alternatives to its own selection.
 */
export function passes(species: IndexedSpecies, filters: Filters, except: DimKey[] = []): boolean {
  for (const dim of DIM_ORDER) {
    const selected = filters[dim];
    if (!selected.length || except.includes(dim)) continue;
    const values = species.dims[dim];
    if (AND_DIMS.includes(dim)) {
      if (!selected.every((value) => values.includes(value))) return false;
    } else if (!values.some((value) => selected.includes(value))) {
      return false;
    }
  }
  return true;
}

export interface DimCounts {
  all: Map<string, number>;
  current: Map<string, number>;
}

/** Totals in the whole collection and counts under the filters of every other dimension. */
export function countDimension(
  species: IndexedSpecies[],
  filters: Filters,
  dim: DimKey
): DimCounts {
  const all = new Map<string, number>();
  const current = new Map<string, number>();
  for (const s of species) {
    const ok = passes(s, filters, [dim]);
    for (const value of s.dims[dim]) {
      all.set(value, (all.get(value) ?? 0) + 1);
      if (ok) current.set(value, (current.get(value) ?? 0) + 1);
    }
  }
  return { all, current };
}

export function lineageColor(palette: ChartPalette, lineage: string): string {
  return palette.lineage[lineage] ?? palette.lineageFallback;
}

/* ---------------------------------------------------------------- drawing helpers */

export function linearScale(domainMax: number, rangeMax: number) {
  const max = domainMax > 0 ? domainMax : 1;
  return (value: number) => (value / max) * rangeMax;
}

/** Round-ish tick values from 0 to max (inclusive of a "nice" top). */
export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0];
  const rawStep = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep) ?? rawStep;
  const ticks: number[] = [];
  for (let value = 0; value <= max + step * 0.5; value += step) ticks.push(Math.round(value));
  return ticks;
}

export function truncate(text: string, widthPx: number, fontPx = 12): string {
  const maxChars = Math.max(3, Math.floor(widthPx / (fontPx * 0.56)));
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Sequential single-hue ramp between two palette steps, t in [0, 1]. */
export function sequentialColor(t: number, low: string, high: string): string {
  const clamped = Math.min(1, Math.max(0, t));
  const a = hexToRgb(low);
  const b = hexToRgb(high);
  const mix = a.map((channel, i) => Math.round(channel + (b[i] - channel) * clamped));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

/** Readable label color on top of a sequential fill. */
export function labelOnFill(palette: ChartPalette, t: number): string {
  return t > 0.5 ? palette.seqLabelHigh : palette.seqLabelLow;
}

export const percent = (part: number, whole: number) =>
  whole ? Math.round((100 * part) / whole) : 0;

/* ---------------------------------------------------------------- export rows */

const lumWord = (value: boolean | null) => (value === true ? "yes" : value === false ? "no" : "");

export function buildExportRows(species: DashboardSpecies[], lang: string) {
  return species.map((s) => ({
    LUMM_ID: s.id,
    scientific_name: s.name,
    lineage: s.lineage === NONE ? "" : s.lineage,
    family: s.family ?? "",
    genus: s.genus,
    group: s.group ?? "",
    section: s.section ?? "",
    order: s.order ?? "",
    type_specimen_country: s.typeCountry ?? "",
    year_of_publication: s.year ?? "",
    authors: s.authors ?? "",
    lum_mycelium: lumWord(s.lum.mycelium),
    lum_basidiome: lumWord(s.lum.basidiome),
    lum_pileus: lumWord(s.lum.pileus),
    lum_lamellae: lumWord(s.lum.lamellae),
    lum_stipe: lumWord(s.lum.stipe),
    lum_spores: lumWord(s.lum.spores),
    biogeographic_regions: s.regions.map((r) => r.code).join(";"),
    biomes: s.biomes.join(";"),
    substrates: s.substrates.join(";"),
    lifestyles: s.lifestyles.join(";"),
    growth_forms: s.growthForms.join(";"),
    conservation_status: s.conservationStatus ?? "",
    mycobank: s.ids.mycobank ?? "",
    ncbi_taxonomy_id: s.ids.ncbi ?? "",
    inaturalist_taxon_id: s.ids.inaturalist ?? "",
    unite_taxon_id: s.ids.unite ?? "",
    lumm_url: `https://lumm.uneb.br/${lang}/especie/${s.id}`,
  }));
}

export function toCsv(rows: Record<string, string | number>[]): string {
  if (!rows.length) return "";
  const columns = Object.keys(rows[0]);
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [
    columns.join(","),
    ...rows.map((row) => columns.map((c) => escape(row[c])).join(",")),
  ];
  // BOM so spreadsheet tools detect UTF-8 (accented names).
  return `\uFEFF${lines.join("\n")}`;
}

export function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
