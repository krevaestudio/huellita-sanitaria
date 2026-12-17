import { describe, expect, it } from "vitest";
import { fetchAllRows } from "./all-rows";

/** A table behind an API that never returns more than `maxRows` rows per request. */
function table(total: number, maxRows: number) {
  const rows = Array.from({ length: total }, (_, i) => i);
  const requests: [number, number][] = [];
  const page = async (from: number, to: number) => {
    requests.push([from, to]);
    return { data: rows.slice(from, Math.min(to + 1, from + maxRows)), error: null, count: total };
  };
  return { rows, requests, page };
}

describe("fetchAllRows", () => {
  it("returns every row when there are more than one response can hold", async () => {
    const { rows, page } = table(2500, 1000);
    expect(await fetchAllRows(page)).toEqual({ data: rows, error: null });
  });

  it("follows a server limit below the page size", async () => {
    const { rows, page } = table(250, 100);
    expect(await fetchAllRows(page)).toEqual({ data: rows, error: null });
  });

  it("asks once when everything fits, even exactly", async () => {
    for (const total of [0, 3, 1000]) {
      const { rows, requests, page } = table(total, 1000);
      expect(await fetchAllRows(page)).toEqual({ data: rows, error: null });
      expect(requests).toEqual([[0, 999]]);
    }
  });

  it("fails as a whole when a later page fails, instead of returning a short list", async () => {
    const { page } = table(2500, 1000);
    const error = { code: "57014", message: "timeout" };
    const result = await fetchAllRows(async (from, to) =>
      from === 0 ? page(from, to) : { data: null, error, count: null },
    );
    expect(result).toEqual({ data: null, error });
  });

  it("stops when rows are deleted while it reads", async () => {
    // The API answers a range past the last row with this error when it also counts the rows.
    const pastTheEnd = { code: "PGRST103", message: "Requested range not satisfiable" };
    const result = await fetchAllRows(async (from) =>
      from === 0 ? { data: [1, 2], error: null, count: 5 } : { data: null, error: pastTheEnd, count: null },
    );
    expect(result).toEqual({ data: [1, 2], error: null });
  });

  it("keeps reading until an empty page when the API sends no count", async () => {
    const { rows, page } = table(2500, 1000);
    const result = await fetchAllRows(async (from, to) => ({ ...(await page(from, to)), count: null }));
    expect(result).toEqual({ data: rows, error: null });
  });
});
