/** A piece of text placed on a page, as PDF readers report it (PDF units, y grows upwards). */
export type TextPiece = { page: number; x: number; y: number; width: number; height: number; text: string };

/** Consecutive pieces of one line that belong together (a table cell, a label, a value). */
export type Cell = { x: number; end: number; text: string };

/** One printed line: its cells from left to right. */
export type Line = { page: number; y: number; cells: Cell[] };

// Pieces of the same printed line may sit a point or two apart vertically (subscripts, mixed fonts).
const SAME_LINE = 3;
// Gaps narrower than this join pieces into one cell; wider gaps separate table columns.
const CELL_GAP = 6;

function joinCells(pieces: TextPiece[]): Cell[] {
  const cells: Cell[] = [];
  for (const piece of [...pieces].sort((a, b) => a.x - b.x)) {
    const text = piece.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const last = cells.at(-1);
    const gap = last ? piece.x - last.end : Infinity;
    if (last && gap < CELL_GAP) {
      last.text = gap > 0.5 || /\s$/.test(piece.text) || /^\s/.test(piece.text) ? `${last.text} ${text}` : `${last.text}${text}`;
      last.end = Math.max(last.end, piece.x + piece.width);
    } else {
      cells.push({ x: piece.x, end: piece.x + piece.width, text });
    }
  }
  return cells;
}

/** Group pieces into lines (top to bottom, page by page) and each line into cells. */
export function groupLines(pieces: TextPiece[]): Line[] {
  const sorted = pieces.filter((piece) => piece.text.trim()).sort((a, b) => a.page - b.page || b.y - a.y);
  const groups: { page: number; y: number; pieces: TextPiece[] }[] = [];
  for (const piece of sorted) {
    const group = groups.at(-1);
    if (group && group.page === piece.page && group.y - piece.y <= SAME_LINE) group.pieces.push(piece);
    else groups.push({ page: piece.page, y: piece.y, pieces: [piece] });
  }
  return groups.map((group) => ({ page: group.page, y: group.y, cells: joinCells(group.pieces) }));
}
