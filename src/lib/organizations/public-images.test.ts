import { describe, expect, it } from "vitest";
import { fitInside, imagePath, isImagePath, publicImageUrl, unusedImages } from "./public-images";

const OWNER = "11111111-1111-4111-8111-111111111111";
const FILE = "22222222-2222-4222-8222-222222222222";

describe("image paths", () => {
  it("names an image after its owner and points to its public address", () => {
    const path = imagePath(OWNER, FILE);
    expect(path).toBe(`${OWNER}/${FILE}.jpg`);
    expect(isImagePath(OWNER, path)).toBe(true);
    expect(isImagePath(FILE, path)).toBe(false);
    expect(isImagePath(OWNER, `${OWNER}/../x.jpg`)).toBe(false);
    expect(publicImageUrl("https://db.example.test/", "animal-photos", path)).toBe(
      `https://db.example.test/storage/v1/object/public/animal-photos/${OWNER}/${FILE}.jpg`,
    );
  });

  it("lists every file of the owner except the image in use", () => {
    expect(unusedImages(OWNER, ["a.jpg", "b.jpg", "c.png"], `${OWNER}/b.jpg`)).toEqual([`${OWNER}/a.jpg`, `${OWNER}/c.png`]);
    expect(unusedImages(OWNER, ["a.jpg"], null)).toEqual([`${OWNER}/a.jpg`]);
    expect(unusedImages(OWNER, [], null)).toEqual([]);
  });
});

describe("fitInside", () => {
  it.each([
    ["a phone photo", 3024, 4032, { width: 750, height: 1000 }],
    ["a wide photo", 4000, 1000, { width: 1000, height: 250 }],
    ["a small photo, without enlarging it", 400, 300, { width: 400, height: 300 }],
    ["a line", 5000, 1, { width: 1000, height: 1 }],
  ])("sizes %s", (_name, width, height, size) => {
    expect(fitInside(width, height, 1000)).toEqual(size);
  });
});
