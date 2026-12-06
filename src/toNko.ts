import { NASALIZATION, SYLLABIC_N, type Tone } from "./chars.js";
import { toNkoDigits } from "./text.js";
import type { Warning } from "./toLatin.js";

export interface ToNkoOptions {
  /** Convert 0-9 to N'Ko digits. Default true. */
  digits?: boolean;
  /**
   * Drop a repeated vowel the way N'Ko writing does: when two adjacent
   * consonants are followed by the same vowel, the vowel after the first
   * consonant is not written ("bolo" → ߓߟߏ). Default false.
   *
   * Source: Richard Ishida, N'Ko orthography notes, "Vowel absence",
   * https://r12a.github.io/scripts/nkoo/nqo.html. The rule does not apply
   * when the two consonants are the same ("fafa" → ߝߊߝߊ). The source says
   * nothing about tones, nasal vowels, long vowels or chains, so in those
   * cases the vowel is kept: nasal or long vowels, different tones, a tone
   * given on only one of the two vowels, and a vowel whose following
   * syllable already lost its own. When neither vowel has a tone, the
   * vowel is dropped with a warning, because the two tones could differ.
   */
  elideVowels?: boolean;
  /**
   * Read the older Latin spellings è for ɛ and ò for ɔ. A grave accent on
   * e or o then marks the vowel, not a low tone. Default false.
   *
   * Source: An ka taa, "Bambara's Latin Alphabet", notes 8 and 9,
   * https://kalan.ankataa.com/bambara-beg/grammar-i/bambaras-latin-alphabet.
   */
  legacyLatin?: boolean;
}

export interface ToNkoResult {
  text: string;
  warnings: Warning[];
  /**
   * Number of vowels written without a tone mark because the Latin
   * text did not give the tone. A fluent writer has to add them.
   */
  missingTones: number;
}

const LATIN_VOWELS: Readonly<Record<string, string>> = {
  a: "ߊ",
  e: "ߋ",
  i: "ߌ",
  "ɛ": "ߍ",
  u: "ߎ",
  o: "ߏ",
  "ɔ": "ߐ",
};

const LATIN_CONSONANTS: Readonly<Record<string, string>> = {
  b: "ߓ",
  p: "ߔ",
  t: "ߕ",
  j: "ߖ",
  c: "ߗ",
  d: "ߘ",
  r: "ߙ",
  s: "ߛ",
  g: "ߜ",
  f: "ߝ",
  k: "ߞ",
  l: "ߟ",
  m: "ߡ",
  "ɲ": "ߢ",
  n: "ߣ",
  h: "ߤ",
  w: "ߥ",
  y: "ߦ",
};

const PUNCT: Readonly<Record<string, string>> = {
  ",": "߸",
  "!": "߹",
  "?": "؟",
  ";": "؛",
};

const GRAVE = "̀";

const ACCENT_TONES: Readonly<Record<string, Tone>> = {
  "́": "high",
  [GRAVE]: "low",
  "̌": "rising",
  "̂": "falling",
};

const SHORT_MARKS: Readonly<Record<Tone, string>> = {
  high: "߫",
  low: "߬",
  rising: "߭",
  falling: "", // short falling is the unmarked form
};

const LONG_MARKS: Readonly<Record<Tone, string>> = {
  high: "߯",
  low: "߰",
  rising: "߱",
  falling: "߮",
};

const isVowel = (c: string | undefined) => c !== undefined && c in LATIN_VOWELS;
const isLetter = (c: string | undefined) => c !== undefined && /\p{L}/u.test(c);

type Unit =
  | { kind: "consonant"; nko: string }
  | {
      kind: "vowel";
      latin: string;
      tone: Tone | undefined;
      long: boolean;
      nasal: boolean;
      /** Position in the NFC source, for warnings. */
      index: number;
      dropped: boolean;
    }
  | { kind: "text"; nko: string };

/**
 * Applies the repeated-vowel rule (see ToNkoOptions.elideVowels). Works
 * from the end so that a vowel is only dropped before a vowel that stays.
 */
function dropRepeatedVowels(units: Unit[], warnings: Warning[]): void {
  for (let k = units.length - 4; k >= 0; k--) {
    const c1 = units[k];
    const v1 = units[k + 1];
    const c2 = units[k + 2];
    const v2 = units[k + 3];
    if (c1?.kind !== "consonant" || v1?.kind !== "vowel") continue;
    if (c2?.kind !== "consonant" || v2?.kind !== "vowel") continue;
    if (c1.nko === c2.nko || v1.latin !== v2.latin || v2.dropped) continue;
    if (v1.long || v2.long || v1.nasal || v2.nasal || v1.tone !== v2.tone) continue;
    v1.dropped = true;
    if (v1.tone === undefined) {
      warnings.push({
        index: v1.index,
        char: v1.latin,
        message: "Vowel dropped assuming both syllables have the same tone: check.",
      });
    }
  }
}

/**
 * Latin Bambara → N'Ko, assisted mode.
 *
 * Everyday Latin Bambara does not write tones, but N'Ko must. Tones
 * given as accents (á à ǎ â) are converted; every other vowel is left
 * unmarked and counted in `missingTones` so a person can finish the job.
 * All vowels are written in full unless `elideVowels` is set.
 */
export function toNkoDetailed(
  source: string,
  options: ToNkoOptions = {},
): ToNkoResult {
  const opts = { digits: true, elideVowels: false, legacyLatin: false, ...options };
  // Work on decomposed, lower-case text so accents can be read as tone
  // marks, but remember where each piece came from in the NFC text so
  // warning indices match what toLatinDetailed reports.
  const chars: string[] = [];
  const origin: number[] = [];
  Array.from(source.normalize("NFC")).forEach((ch, pos) => {
    for (const piece of ch.normalize("NFD").toLowerCase()) {
      chars.push(piece);
      origin.push(pos);
    }
  });
  const warnings: Warning[] = [];
  const units: Unit[] = [];

  const readTone = (i: number): [Tone | undefined, number] => {
    let tone: Tone | undefined;
    while (i < chars.length && ACCENT_TONES[chars[i]!] !== undefined) {
      tone = ACCENT_TONES[chars[i]!];
      i++;
    }
    return [tone, i];
  };

  /** The Latin vowel letter at i and the index after it, if there is one. */
  const readVowel = (i: number): [string, number] | undefined => {
    const c = chars[i];
    if (c === undefined || !isVowel(c)) return undefined;
    if (opts.legacyLatin && (c === "e" || c === "o") && chars[i + 1] === GRAVE) {
      return [c === "e" ? "ɛ" : "ɔ", i + 2];
    }
    return [c, i + 1];
  };

  let i = 0;
  while (i < chars.length) {
    const c = chars[i]!;
    const prev = chars[i - 1];

    const vowel = readVowel(i);
    if (vowel) {
      const [latin, afterLetter] = vowel;
      let [tone, j] = readTone(afterLetter);
      let long = false;
      const second = readVowel(j);
      if (second && second[0] === latin) {
        long = true;
        const [tone2, k] = readTone(second[1]);
        tone = tone ?? tone2;
        j = k;
      }
      let nasal = false;
      if (chars[j] === "n" && !isVowel(chars[j + 1]) && chars[j + 1] !== "y") {
        nasal = true;
        j++;
      }
      units.push({ kind: "vowel", latin, tone, long, nasal, index: origin[i]!, dropped: false });
      i = j;
      continue;
    }

    // Syllabic n: a word-initial n before a consonant, or n alone.
    if (c === "n" && !isLetter(prev) && !isVowel(chars[i + 1]) && chars[i + 1] !== "y") {
      const [tone, j] = readTone(i + 1);
      units.push({ kind: "text", nko: SYLLABIC_N + (tone ? SHORT_MARKS[tone] : "") });
      i = j;
      continue;
    }

    const two = c + (chars[i + 1] ?? "");
    if (two === "ny" && isVowel(chars[i + 2])) {
      units.push({ kind: "consonant", nko: "ߢ" });
      i += 2;
      continue;
    }
    if (two === "rr") {
      units.push({ kind: "consonant", nko: "ߚ" });
      i += 2;
      continue;
    }
    if (two === "gb") {
      units.push({ kind: "consonant", nko: "ߜ" });
      i += 2;
      continue;
    }
    if (two === "sh") {
      warnings.push({ index: origin[i]!, char: "sh", message: "'sh' written as ߛ (s): check." });
      units.push({ kind: "consonant", nko: "ߛ" });
      i += 2;
      continue;
    }
    if (c === "ŋ") {
      warnings.push({ index: origin[i]!, char: c, message: "'ŋ' written as ߒ: check." });
      units.push({ kind: "text", nko: SYLLABIC_N });
      i++;
      continue;
    }
    if (c in LATIN_CONSONANTS) {
      units.push({ kind: "consonant", nko: LATIN_CONSONANTS[c]! });
      i++;
      continue;
    }
    if (c in PUNCT) {
      units.push({ kind: "text", nko: PUNCT[c]! });
      i++;
      continue;
    }
    if (isLetter(c)) {
      warnings.push({
        index: origin[i]!,
        char: c,
        message: `No N'Ko letter for '${c}' yet: left as is.`,
      });
    }
    units.push({ kind: "text", nko: c });
    i++;
  }

  if (opts.elideVowels) dropRepeatedVowels(units, warnings);

  let out = "";
  let missingTones = 0;
  for (const u of units) {
    if (u.kind !== "vowel") {
      out += u.nko;
      continue;
    }
    if (u.dropped) continue;
    let mark = "";
    if (u.tone) mark = u.long ? LONG_MARKS[u.tone] : SHORT_MARKS[u.tone];
    else {
      missingTones++;
      if (u.long) {
        warnings.push({
          index: u.index,
          char: u.latin,
          message: "Long vowel without a tone: the tone mark must be added by hand.",
        });
      }
    }
    out += LATIN_VOWELS[u.latin]! + (u.nasal ? NASALIZATION : "") + mark;
  }

  if (opts.digits) out = toNkoDigits(out);
  warnings.sort((a, b) => a.index - b.index);
  return { text: out.normalize("NFC"), warnings, missingTones };
}

/** Latin Bambara → N'Ko (assisted mode, see toNkoDetailed). */
export function toNko(source: string, options: ToNkoOptions = {}): string {
  return toNkoDetailed(source, options).text;
}
