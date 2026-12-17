/** Rows asked for per request: the API's default limit (`api.max_rows`). */
const PAGE_SIZE = 1000;

/** The API's error for a range past the last row, sent when the rows are also counted. */
const PAST_THE_END = "PGRST103";

type Page<Row, Failure> = { data: Row[] | null; error: Failure | null; count: number | null };

/**
 * Every row of a query, however many requests it takes. The API cuts a response at its row limit
 * without an error, so a plain `select` would silently drop the rest of a long history.
 *
 * `fetchPage` must select with `{ count: "exact" }`, apply `.range(from, to)` and sort by a unique
 * column last, so no row moves between pages.
 */
export async function fetchAllRows<Row, Failure extends { code?: string }>(
  fetchPage: (from: number, to: number) => PromiseLike<Page<Row, Failure>>,
): Promise<{ data: Row[]; error: null } | { data: null; error: Failure }> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await fetchPage(rows.length, rows.length + PAGE_SIZE - 1);
    // Rows deleted while reading can leave the next page past the end: there is nothing else to read.
    if (error?.code === PAST_THE_END) return { data: rows, error: null };
    if (error) return { data: null, error };
    rows.push(...(data ?? []));
    if (!data?.length || (count !== null && rows.length >= count)) return { data: rows, error: null };
  }
}
