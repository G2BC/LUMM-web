import { createContext, useContext } from "react";
import type { LumState } from "./types";

/**
 * Chart colors that SVG marks need as literal values (fills are computed in JS, e.g. the
 * sequential ramp), so they cannot come from CSS variables. Text, axes, borders and surfaces use
 * the shadcn theme tokens instead and follow the `.dark` class on their own.
 *
 * Each mode is selected for its own surface, not flipped: the categorical slots were validated
 * with the dataviz palette validator (adjacent pairs, CVD ΔE ≥ 8, normal-vision ΔE ≥ 15) against
 * white (light) and the dark card `#162318` (dark). Lineage marks always carry a direct label or
 * sit next to a legend and the species table, so identity never relies on color alone.
 */
export type ChartMode = "light" | "dark";

export interface ChartPalette {
  /** The five bioluminescent lineages, in `LINEAGE_ORDER`. */
  lineage: Record<string, string>;
  lineageFallback: string;
  /** Label color inside a lineage fill, when it is not `lineageLabelDefault`. */
  lineageLabel: Record<string, string>;
  lineageLabelDefault: string;
  /** Single-series bars and "yes". */
  accent: string;
  /** Whole-collection context behind filtered bars. */
  ghost: string;
  /** "No" and "no value recorded". */
  no: string;
  /** "Unknown" (no record): recessive fill plus a visible outline. */
  unknown: string;
  unknownStroke: string;
  /** Sequential ramp, from near the surface to the strongest step. */
  seqLow: string;
  seqHigh: string;
  /** Label on the low and high half of the sequential ramp. */
  seqLabelLow: string;
  seqLabelHigh: string;
  lumFill: Record<LumState, string>;
  lumText: Record<LumState, string>;
  /** Reserved status colors (always paired with an icon and a word). */
  status: { good: string; partial: string; gap: string };
  surface: string;
  ink: string;
  grid: string;
  gridFaint: string;
  axis: string;
  emptyText: string;
}

const LIGHT: ChartPalette = {
  lineage: {
    Mycenoid: "#2a78d6",
    Omphalotus: "#eb6834",
    Armillaria: "#1baf7a",
    Lucentipes: "#eda100",
    Eoscyphella: "#e87ba4",
  },
  lineageFallback: "#94a3b8",
  lineageLabel: { Lucentipes: "#0b0b0b" },
  lineageLabelDefault: "#ffffff",
  accent: "#118a2a",
  ghost: "#e2e8f0",
  no: "#94a3b8",
  unknown: "#f1f5f9",
  unknownStroke: "#cbd5e1",
  seqLow: "#e3f2e5",
  seqHigh: "#0b5d1c",
  seqLabelLow: "#0f172a",
  seqLabelHigh: "#ffffff",
  lumFill: { yes: "#118a2a", no: "#94a3b8", unknown: "#f1f5f9" },
  lumText: { yes: "#ffffff", no: "#0f172a", unknown: "#475569" },
  status: { good: "#16a34a", partial: "#d97706", gap: "#dc2626" },
  surface: "#ffffff",
  ink: "#0f172a",
  grid: "#e2e8f0",
  gridFaint: "#eef2f6",
  axis: "#cbd5e1",
  emptyText: "#94a3b8",
};

const DARK: ChartPalette = {
  lineage: {
    Mycenoid: "#338ced",
    Omphalotus: "#e76624",
    Armillaria: "#00a888",
    Lucentipes: "#d28e05",
    Eoscyphella: "#e24d8b",
  },
  lineageFallback: "#7c8a99",
  lineageLabel: { Lucentipes: "#0b0b0b" },
  lineageLabelDefault: "#ffffff",
  accent: "#0aac23",
  ghost: "#2a3b2e",
  no: "#7c8a99",
  unknown: "#1d2c20",
  unknownStroke: "#4f6253",
  seqLow: "#223d28",
  seqHigh: "#4fd16a",
  seqLabelLow: "#f1f5f9",
  seqLabelHigh: "#0b0b0b",
  lumFill: { yes: "#0aac23", no: "#7c8a99", unknown: "#1d2c20" },
  lumText: { yes: "#0b0b0b", no: "#0b0b0b", unknown: "#c3cdc5" },
  status: { good: "#0aac23", partial: "#fbb315", gap: "#dc3c3d" },
  surface: "#162318",
  ink: "#f1f5f9",
  grid: "#2a3b2e",
  gridFaint: "#1f3023",
  axis: "#4f6253",
  emptyText: "#7c8a99",
};

export const CHART_PALETTES: Record<ChartMode, ChartPalette> = { light: LIGHT, dark: DARK };

export const ChartModeContext = createContext<ChartMode>("light");

export function useChartMode(): ChartMode {
  return useContext(ChartModeContext);
}

export function useChartPalette(): ChartPalette {
  return CHART_PALETTES[useContext(ChartModeContext)];
}
