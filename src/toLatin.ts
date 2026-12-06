import {
  AMBIGUOUS_LETTERS,
  CONSONANTS,
  DAGBASINNA,
  DOUBLE_DOT_ABOVE,
  DROPPED,
  LATIN_TONE_ACCENTS,
  NASALIZATION,
  PUNCTUATION,
  SYLLABIC_N,
  TONE_MARKS,
  VOWELS,
  type ToneMark,
} from "./chars.js";
import { toLatinDigits } from "./text.js";

export interface ToLatinOptions {
  /**
   * "none" (default): no tones, like everyday Latin Bambara.
   * "accents": tones as accents (á high, à low, ǎ rising).
   */
  tones?: "none" | "accents";
  /**
   * With tones: "accents", also write the default short falling tone
   * (unmarked in N'Ko) as â. Off by default.
   */
  markFalling?: boolean;
  /** Convert N'Ko digits to 0-9. Default true. */
  digits?: boolean;
}

export interface Warning {
  /**
   * Index of the character the warning is about, counted in code points
   * of the source text after NFC normalization.
   */
  index: number;
  char: string;
  message: string;
}

export interface ToLatinResult {
  text: string;
  warnings: Warning[];
}

type Unit =
  | { kind: "vowel"; base: string; tone?: ToneMark; nasal: boolean; index: number }
  | { kind: "consonant"; base: string; dotted: boolean; index: number }
  | { kind: "syllabicN"; tone?: ToneMark; nasal: boolean; index: number }
  | { kind: "noVowel"; index: number }
  | { kind: "other"; text: string; index: number };

function tokenize(source: string): Unit[] {
  const chars = Array.from(source.normalize("NFC"));
  const units: Unit[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    const start = i;
    if (ch in VOWELS || ch === SYLLABIC_N) {
      let tone: ToneMark | undefined;
      let nasal = false;
      while (i + 1 < chars.length) {
        const next = chars[i + 1]!;
        if (next in TONE_MARKS) tone = TONE_MARKS[next];
        else if (next === NASALIZATION) nasal = true;
        else if (next === DOUBLE_DOT_ABOVE) {
          /* ignored on vowels */
        } else break;
        i++;
      }
      units.push(
        ch === SYLLABIC_N
          ? { kind: "syllabicN", tone, nasal, index: start }
          : { kind: "vowel", base: VOWELS[ch]!, tone, nasal, index: start },
      );
    } else if (ch in CONSONANTS) {
      let dotted = false;
      while (i + 1 < chars.length && chars[i + 1] === DOUBLE_DOT_ABOVE) {
        dotted = true;
        i++;
      }
      units.push({ kind: "consonant", base: ch, dotted, index: start });
    } else if (ch === DAGBASINNA) {
      units.push({ kind: "noVowel", index: i });
    } else if (DROPPED.has(ch)) {
      continue;
    } else {
      units.push({ kind: "other", text: PUNCTUATION[ch] ?? ch, index: i });
    }
  }
  return units;
}

function accentFor(tone: ToneMark | undefined, opts: ToLatinOptions): string {
  if (opts.tones !== "accents") return "";
  if (!tone) return opts.markFalling ? LATIN_TONE_ACCENTS.falling : "";
  return LATIN_TONE_ACCENTS[tone.tone];
}

function writeVowel(
  base: string,
  tone: ToneMark | undefined,
  nasal: boolean,
  opts: ToLatinOptions,
): string {
  const accent = accentFor(tone, opts);
  const long = tone?.long ? base : "";
  return base + accent + long + (nasal ? "n" : "");
}

/**
 * In N'Ko, when two syllables in a row share the same vowel, the first
 * vowel is not written: ߓߡߊߣߊ߲ is read "bamanan". This finds the vowel
 * a bare consonant borrows from the next syllable.
 */
function borrowedVowel(units: Unit[], from: number): Unit | undefined {
  const next = units[from + 1];
  if (!next || next.kind !== "consonant") return undefined;
  for (let j = from + 1; j < units.length; j++) {
    const u = units[j]!;
    if (u.kind === "vowel") return u;
    if (u.kind !== "consonant") return undefined;
  }
  return undefined;
}

/** N'Ko → Latin Bambara, with warnings for uncertain letters. */
export function toLatinDetailed(
  source: string,
  options: ToLatinOptions = {},
): ToLatinResult {
  const opts: ToLatinOptions = { tones: "none", digits: true, ...options };
  const units = tokenize(source);
  const warnings: Warning[] = [];
  let out = "";

  units.forEach((u, idx) => {
    switch (u.kind) {
      case "vowel":
        out += writeVowel(u.base, u.tone, u.nasal, opts);
        break;
      case "syllabicN":
        out += "n" + accentFor(u.tone, opts) + (u.nasal ? "n" : "");
        break;
      case "consonant": {
        out += CONSONANTS[u.base];
        if (AMBIGUOUS_LETTERS.has(u.base) || u.dotted) {
          warnings.push({
            index: u.index,
            char: u.base,
            message: u.dotted
              ? "Letter with double dot (borrowed sound): check the reading."
              : "This letter can be read several ways depending on the dialect.",
          });
        }
        const borrowed = borrowedVowel(units, idx);
        if (borrowed && borrowed.kind === "vowel") {
          out += writeVowel(borrowed.base, borrowed.tone, false, opts);
        }
        break;
      }
      case "noVowel":
        break;
      case "other":
        out += u.text;
        break;
    }
  });

  if (opts.digits) out = toLatinDigits(out);
  return { text: out.normalize("NFC"), warnings };
}

/** N'Ko → Latin Bambara. */
export function toLatin(source: string, options: ToLatinOptions = {}): string {
  return toLatinDetailed(source, options).text;
}
