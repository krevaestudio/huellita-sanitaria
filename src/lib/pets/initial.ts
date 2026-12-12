const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** First visible character of a pet's name, upper-cased, for its round avatar ("?" when blank). */
export function petInitial(name: string): string {
  const first = graphemes.segment(name.trim())[Symbol.iterator]().next();
  return first.done ? "?" : first.value.segment.toLocaleUpperCase();
}
