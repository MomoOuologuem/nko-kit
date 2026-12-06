import {
  NASALIZATION,
  NKO_RANGE_END,
  NKO_RANGE_START,
  TONE_MARKS,
} from "./chars.js";

const NKO_DIGIT_ZERO = 0x07c0;

function isNkoCodePoint(cp: number): boolean {
  return cp >= NKO_RANGE_START && cp <= NKO_RANGE_END;
}

/** True if the text contains at least one N'Ko character. */
export function containsNko(text: string): boolean {
  for (const ch of text) {
    if (isNkoCodePoint(ch.codePointAt(0)!)) return true;
  }
  return false;
}

/**
 * True if every letter of the text is N'Ko. Spaces, digits and
 * punctuation are ignored.
 */
export function isNko(text: string): boolean {
  let letters = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (isNkoCodePoint(cp)) {
      letters++;
      continue;
    }
    if (/\p{L}/u.test(ch)) return false;
  }
  return letters > 0;
}

/**
 * Puts combining marks in canonical order (nasalization before tone)
 * so that two spellings of the same word compare equal.
 */
export function normalizeNko(text: string): string {
  return text.normalize("NFC");
}

/** Removes tone marks, keeps nasalization. Useful for search. */
export function stripTones(text: string): string {
  let out = "";
  for (const ch of text) {
    if (ch in TONE_MARKS) continue;
    out += ch;
  }
  return out;
}

/** Removes tone marks and nasalization. */
export function stripDiacritics(text: string): string {
  return stripTones(text).split(NASALIZATION).join("");
}

/** ߁߉߄߉ → 1949 */
export function toLatinDigits(text: string): string {
  return text.replace(/[\u07C0-\u07C9]/g, (d) =>
    String(d.charCodeAt(0) - NKO_DIGIT_ZERO),
  );
}

/** 1949 → ߁߉߄߉ */
export function toNkoDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) =>
    String.fromCharCode(NKO_DIGIT_ZERO + Number(d)),
  );
}

/**
 * Wraps N'Ko text in Unicode directional isolates (RLI … PDI) so it
 * displays right-to-left correctly inside left-to-right text, as the
 * W3C recommends.
 */
export function isolateRtl(text: string): string {
  return `\u2067${text}\u2069`;
}
