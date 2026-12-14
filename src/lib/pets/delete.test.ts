import { describe, expect, it } from "vitest";
import { listFolderPaths, FOLDER_PAGE_SIZE } from "./delete";

const petId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

function fakeFolder(names: string[]) {
  const calls: number[] = [];
  const list = async (offset: number) => {
    calls.push(offset);
    const page = names.slice(offset, offset + FOLDER_PAGE_SIZE).map((name) => ({ id: `id-${name}`, name }));
    return { data: page, error: null };
  };
  return { list, calls };
}

describe("listFolderPaths", () => {
  it("returns every file of the pet folder, across pages beyond the first 1000", async () => {
    const names = Array.from({ length: FOLDER_PAGE_SIZE * 2 + 5 }, (_, i) => `file-${i}.pdf`);
    const { list, calls } = fakeFolder(names);
    const result = await listFolderPaths(petId, list);
    expect(result.error).toBeNull();
    expect(result.paths).toHaveLength(names.length);
    expect(result.paths[0]).toBe(`${petId}/file-0.pdf`);
    expect(result.paths.at(-1)).toBe(`${petId}/file-${names.length - 1}.pdf`);
    expect(calls).toEqual([0, FOLDER_PAGE_SIZE, FOLDER_PAGE_SIZE * 2]);
  });

  it("skips folder placeholders, which have no id", async () => {
    const list = async () => ({ data: [{ id: null, name: "sub" }, { id: "x", name: "a.pdf" }], error: null });
    expect((await listFolderPaths(petId, list)).paths).toEqual([`${petId}/a.pdf`]);
  });

  it("stops and reports the error when a page fails", async () => {
    const failure = { message: "boom" };
    const list = async () => ({ data: null, error: failure });
    expect(await listFolderPaths(petId, list)).toEqual({ paths: [], error: failure });
  });
});
