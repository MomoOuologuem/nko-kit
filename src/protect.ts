/**
 * What applications insert or interpret in their texts and must never be
 * transliterated (see ToNkoOptions.placeholders).
 */
const PLACEHOLDERS: readonly RegExp[] = [
  // printf: %s %d %1$s %@ %1$@ %.2f %05d %lld %%. There is no space flag,
  // so the percent sign in "20 % jɛgɛ" stays text.
  /%(?:\d+\$)?[-+#0]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|h|ll|l|L|q|j|z|t)?[diouxXeEfFgGaAcCsSpn@%]/gu,
  // Python %(name)s and Ruby %{name}
  /%\([^()\s]+\)[-+#0]*\d*(?:\.\d+)?[diouxXeEfFgGcrsa]/gu,
  /%\{[^{}\s]+\}/gu,
  // {{name}} and {{count, number}}
  /\{\{[^{}]*\}\}/gu,
  // One pair of braces holding a name, a number or a format: {} {0} {name}
  // { $name } {0:N2} {:?} {0, number}. ICU sub-messages such as {# jours}
  // hold text, so they are converted.
  /\{\s*[$-]?[\w.]*\s*(?:[,:][^{}]*)?\}/gu,
  // Escapes: \n \' \" \\ and \uXXXX
  /\\u[0-9A-Fa-f]{4}|\\[\s\S]/gu,
  // XML/HTML comments and tags, entities
  /<!--[\s\S]*?-->|<\/?[A-Za-z][^<>]*>/gu,
  /&(?:[A-Za-z][A-Za-z0-9]*|#\d+|#[xX][0-9A-Fa-f]+);/gu,
  // Links, without a final punctuation mark, and e-mail addresses
  /\b(?:(?:https?|ftp):\/\/|www\.)[^\s<>"']*[^\s<>"'.,;:!?)]/gu,
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu,
];

function toGlobal(pattern: string | RegExp): RegExp {
  if (typeof pattern === "string") {
    return new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gu");
  }
  return new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, "") + "g");
}

/**
 * Ranges [start, end) of `text`, in UTF-16 code units, to leave untouched:
 * the built-in placeholders if asked, plus the `keep` patterns (strings
 * match exactly). Overlapping ranges are merged.
 */
export function protectedRanges(
  text: string,
  placeholders: boolean,
  keep: ReadonlyArray<string | RegExp>,
): Array<[number, number]> {
  const patterns = [...(placeholders ? PLACEHOLDERS : []), ...keep.map(toGlobal)];
  const found: Array<[number, number]> = [];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      if (m[0].length > 0) found.push([m.index!, m.index! + m[0].length]);
    }
  }
  found.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const [start, end] of found) {
    const last = merged[merged.length - 1];
    if (last && start < last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
