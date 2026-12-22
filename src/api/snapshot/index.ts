import { API } from "@/api";

export interface SnapshotDownloadResponse {
  url: string;
  expires_in_seconds: number;
  version: number;
  lang: string;
  format: string;
}

export type SnapshotLang = "pt" | "en";

/** Public JSON snapshot produced by LUMM-server `scripts/snapshot_db.py`. Keys are localized. */
export interface SnapshotPayload {
  version: number;
  lang: SnapshotLang;
  generated_at: string;
  total_records: number;
  data: Record<string, unknown>[];
}

export async function fetchSnapshotDownloadUrl(
  lang: string,
  format: "xlsx" | "json",
  version?: number,
  signal?: AbortSignal
): Promise<SnapshotDownloadResponse> {
  const params: Record<string, string | number> = { lang, format };
  if (version !== undefined) params.version = version;
  const { data } = await API.get<SnapshotDownloadResponse>("/snapshots/latest/download", {
    params,
    signal,
  });
  return data;
}

export function resolveSnapshotUrl(url: string): string {
  return import.meta.env.PROD ? url.replace(/^http:\/\//i, "https://") : url;
}

/** Downloads the latest JSON snapshot (presigned object-storage URL, outside the API host). */
export async function fetchSnapshotData(
  lang: SnapshotLang,
  signal?: AbortSignal
): Promise<SnapshotPayload> {
  const meta = await fetchSnapshotDownloadUrl(lang, "json", undefined, signal);
  const response = await fetch(resolveSnapshotUrl(meta.url), { signal });
  if (!response.ok) {
    throw new Error(`Snapshot download failed with status ${response.status}`);
  }
  return (await response.json()) as SnapshotPayload;
}
