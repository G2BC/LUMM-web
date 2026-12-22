import { createContext, useContext } from "react";
import type { SnapshotLang } from "@/api/snapshot";
import type { DashboardMeta, DimKey, Filters, IndexedSpecies } from "./types";

export interface DashboardContextValue {
  lang: SnapshotLang;
  meta: DashboardMeta;
  /** Every species in the snapshot. */
  species: IndexedSpecies[];
  /** Species that pass all active filters. */
  filtered: IndexedSpecies[];
  filters: Filters;
  toggle: (_dim: DimKey, _value: string) => void;
  /** Replaces the selection of several dimensions at once (empty array clears one). */
  setDimensions: (_patch: Partial<Filters>) => void;
  formatValue: (_dim: DimKey, _value: string) => string;
  /** Full region name as stored in the snapshot. */
  regionName: (_code: string) => string;
  describeFilters: () => string;
  openSpecies: (_species: IndexedSpecies) => void;
}

export const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const value = useContext(DashboardContext);
  if (!value) throw new Error("useDashboard must be used inside DashboardContext");
  return value;
}
