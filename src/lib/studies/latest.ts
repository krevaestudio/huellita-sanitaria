type Sampled = { panel: string | null; sampled_on: string };

export type PanelGroup<T> = { panel: string | null; sampled_on: string; rows: T[] };

/** Rows of the most recent sample date of each panel; newest panels first, then by panel name. */
export function latestPerPanel<T extends Sampled>(rows: readonly T[]): PanelGroup<T>[] {
  const latest = new Map<string | null, string>();
  for (const row of rows) {
    const current = latest.get(row.panel);
    if (!current || row.sampled_on > current) latest.set(row.panel, row.sampled_on);
  }
  return [...latest.entries()]
    .map(([panel, sampled_on]) => ({
      panel,
      sampled_on,
      rows: rows.filter((row) => row.panel === panel && row.sampled_on === sampled_on),
    }))
    .sort((a, b) => b.sampled_on.localeCompare(a.sampled_on) || (a.panel ?? "").localeCompare(b.panel ?? ""));
}

/** Every row from the most recent sample date across all panels. */
export function latestSampleRows<T extends Sampled>(rows: readonly T[]): { sampled_on: string; rows: T[] } | null {
  if (rows.length === 0) return null;
  const sampled_on = rows.reduce((max, row) => (row.sampled_on > max ? row.sampled_on : max), rows[0].sampled_on);
  return { sampled_on, rows: rows.filter((row) => row.sampled_on === sampled_on) };
}
