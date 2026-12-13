import { describe, expect, it } from "vitest";
import { groupLines, type TextPiece } from "./layout";

const piece = (x: number, y: number, text: string, width = text.length * 5): TextPiece => ({ page: 1, x, y, width, height: 10, text });

describe("groupLines", () => {
  it("joins pieces of one line top to bottom and splits columns at wide gaps", () => {
    const lines = groupLines([
      piece(392, 585, "12"),
      piece(11, 584, "Hemoglobina"),
      piece(404, 584, "-", 3),
      piece(410, 585, "18"),
      piece(249, 584, "13.7"),
      piece(11, 600, "Eritrocitos"),
    ]);
    expect(lines.map((line) => line.cells.map((cell) => cell.text))).toEqual([["Eritrocitos"], ["Hemoglobina", "13.7", "12 - 18"]]);
  });

  it("keeps pages apart and skips blank pieces", () => {
    const lines = groupLines([{ ...piece(10, 700, "Hoja 2"), page: 2 }, piece(10, 700, "Hoja 1"), piece(50, 700, "   ")]);
    expect(lines.map((line) => [line.page, line.cells.map((cell) => cell.text)])).toEqual([[1, ["Hoja 1"]], [2, ["Hoja 2"]]]);
  });

  it("joins touching pieces of one word without a space", () => {
    const [line] = groupLines([piece(10, 700, "Gluc", 20), piece(30, 700, "emia", 20)]);
    expect(line.cells).toEqual([{ x: 10, end: 50, text: "Glucemia" }]);
  });
});
