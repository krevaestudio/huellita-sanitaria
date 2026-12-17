/** Rows asked for per request: the API's default limit (`api.max_rows`). */
const PAGE_SIZE = 1000;

type Page<Row, Failure> = { data: Row[] | null; error: Failure | null; count: number | null };

/**
 * Every row of a query, however many requests it takes. The API cuts a response at its row limit
 * without an error, so a plain `select` would silently drop the rest of a long history.
 *
 * `fetchPage` must select with `{ count: "exact" }`, apply `.range(from, to)` and sort by a unique
 * column last, so no row moves between pages.
 */
export async function fetchAllRows<Row, Failure>(
  fetchPage: (from: number, to: number) => PromiseLike<Page<Row, Failure>>,
): Promise<{ data: Row[]; error: null } | { data: null; error: Failure }> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await fetchPage(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) return { data: null, error };
    rows.push(...(data ?? []));
    // An empty page: rows were deleted while reading, so `count` can no longer be reached.
    if (!data?.length || rows.length >= (count ?? 0)) return { data: rows, error: null };
  }
}
