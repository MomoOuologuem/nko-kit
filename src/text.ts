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

export type TextDirection = "rtl" | "ltr" | "neutral";

/**
 * Unicode blocks of right-to-left scripts. Every letter inside them is
 * right-to-left and every letter outside is not (checked against the
 * Unicode 17 character database).
 */
const RTL_BLOCKS: ReadonlyArray<readonly [number, number]> = [
  [0x0590, 0x08ff], // Hebrew, Arabic, Syriac, Thaana, N'Ko, Samaritan, Mandaic
  [0xfb1d, 0xfdff], // Hebrew and Arabic presentation forms
  [0xfe70, 0xfeff], // Arabic presentation forms B
  [0x10800, 0x10fff], // Garay, Hanifi Rohingya, Yezidi and older scripts
  [0x1e800, 0x1efff], // Adlam, Mende Kikakui, Arabic mathematical letters
];

const LETTER = /\p{L}/u;

/** Modifier letters that are neutral for the bidi algorithm (Unicode 17). */
const NEUTRAL_LETTER = /[\u02B9\u02BA\u02C6-\u02CF\u02EC\u0374\u2E2F\uA67F\uA717-\uA71F\uA788]/u;

function isRtlBlock(cp: number): boolean {
  return RTL_BLOCKS.some(([start, end]) => cp >= start && cp <= end);
}

/**
 * Direction of a text from its first strong character, like the HTML
 * attribute dir="auto" and rule P2 of the Unicode bidi algorithm: N'Ko,
 * Arabic, Hebrew, Adlam… give "rtl", Latin and other letters give "ltr".
 * N'Ko and Adlam digits and the marks LRM, RLM and ALM also decide; other
 * digits, punctuation, emoji and text inside directional isolates are
 * skipped. A text with no strong character gives "neutral".
 */
export function textDirection(text: string): TextDirection {
  let isolates = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp >= 0x2066 && cp <= 0x2068) {
      isolates++; // LRI, RLI, FSI
      continue;
    }
    if (cp === 0x2069) {
      if (isolates > 0) isolates--; // PDI
      continue;
    }
    if (isolates > 0) continue;
    if (cp === 0x200e) return "ltr"; // LEFT-TO-RIGHT MARK
    if (cp === 0x200f || cp === 0x061c) return "rtl"; // RIGHT-TO-LEFT MARK, ARABIC LETTER MARK
    if ((cp >= 0x07c0 && cp <= 0x07c9) || (cp >= 0x1e950 && cp <= 0x1e959)) {
      return "rtl"; // N'Ko and Adlam digits are strong right-to-left
    }
    if (!LETTER.test(ch) || NEUTRAL_LETTER.test(ch)) continue;
    return isRtlBlock(cp) ? "rtl" : "ltr";
  }
  return "neutral";
}
