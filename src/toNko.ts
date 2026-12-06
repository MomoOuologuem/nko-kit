import { NASALIZATION, SYLLABIC_N, type Tone } from "./chars.js";
import { toNkoDigits } from "./text.js";
import type { Warning } from "./toLatin.js";

export interface ToNkoOptions {
  /** Convert 0-9 to N'Ko digits. Default true. */
  digits?: boolean;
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
  a: "\u07CA",
  e: "\u07CB",
  i: "\u07CC",
  "ɛ": "\u07CD",
  u: "\u07CE",
  o: "\u07CF",
  "ɔ": "\u07D0",
};

const LATIN_CONSONANTS: Readonly<Record<string, string>> = {
  b: "\u07D3",
  p: "\u07D4",
  t: "\u07D5",
  j: "\u07D6",
  c: "\u07D7",
  d: "\u07D8",
  r: "\u07D9",
  s: "\u07DB",
  g: "\u07DC",
  f: "\u07DD",
  k: "\u07DE",
  l: "\u07DF",
  m: "\u07E1",
  "ɲ": "\u07E2",
  n: "\u07E3",
  h: "\u07E4",
  w: "\u07E5",
  y: "\u07E6",
};

const PUNCT: Readonly<Record<string, string>> = {
  ",": "\u07F8",
  "!": "\u07F9",
  "?": "\u061F",
  ";": "\u061B",
};

const ACCENT_TONES: Readonly<Record<string, Tone>> = {
  "\u0301": "high",
  "\u0300": "low",
  "\u030C": "rising",
  "\u0302": "falling",
};

const SHORT_MARKS: Readonly<Record<Tone, string>> = {
  high: "\u07EB",
  low: "\u07EC",
  rising: "\u07ED",
  falling: "", // short falling is the unmarked form
};

const LONG_MARKS: Readonly<Record<Tone, string>> = {
  high: "\u07EF",
  low: "\u07F0",
  rising: "\u07F1",
  falling: "\u07EE",
};

const isVowel = (c: string | undefined) => c !== undefined && c in LATIN_VOWELS;
const isLetter = (c: string | undefined) => c !== undefined && /\p{L}/u.test(c);

/**
 * Latin Bambara → N'Ko, assisted mode.
 *
 * Everyday Latin Bambara does not write tones, but N'Ko must. Tones
 * given as accents (á à ǎ â) are converted; every other vowel is left
 * unmarked and counted in `missingTones` so a person can finish the job.
 * All vowels are written in full (the N'Ko rule that drops a repeated
 * vowel is not applied yet).
 */
export function toNkoDetailed(
  source: string,
  options: ToNkoOptions = {},
): ToNkoResult {
  const opts = { digits: true, ...options };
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
  let missingTones = 0;
  let out = "";

  const readTone = (i: number): [Tone | undefined, number] => {
    let tone: Tone | undefined;
    while (i < chars.length && ACCENT_TONES[chars[i]!] !== undefined) {
      tone = ACCENT_TONES[chars[i]!];
      i++;
    }
    return [tone, i];
  };

  let i = 0;
  while (i < chars.length) {
    const c = chars[i]!;
    const prev = chars[i - 1];

    if (isVowel(c)) {
      const start = i;
      let [tone, j] = readTone(i + 1);
      let long = false;
      if (chars[j] === c) {
        long = true;
        const [tone2, k] = readTone(j + 1);
        tone = tone ?? tone2;
        j = k;
      }
      let nasal = false;
      if (chars[j] === "n" && !isVowel(chars[j + 1]) && chars[j + 1] !== "y") {
        nasal = true;
        j++;
      }
      let mark = "";
      if (tone) mark = long ? LONG_MARKS[tone] : SHORT_MARKS[tone];
      else {
        missingTones++;
        if (long) {
          warnings.push({
            index: origin[start]!,
            char: c,
            message: "Long vowel without a tone: the tone mark must be added by hand.",
          });
        }
      }
      out += LATIN_VOWELS[c] + (nasal ? NASALIZATION : "") + mark;
      i = j;
      continue;
    }

    // Syllabic n: a word-initial n before a consonant, or n alone.
    if (c === "n" && !isLetter(prev) && !isVowel(chars[i + 1]) && chars[i + 1] !== "y") {
      const [tone, j] = readTone(i + 1);
      out += SYLLABIC_N + (tone ? SHORT_MARKS[tone] : "");
      i = j;
      continue;
    }

    const two = c + (chars[i + 1] ?? "");
    if (two === "ny" && isVowel(chars[i + 2])) {
      out += "\u07E2";
      i += 2;
      continue;
    }
    if (two === "rr") {
      out += "\u07DA";
      i += 2;
      continue;
    }
    if (two === "gb") {
      out += "\u07DC";
      i += 2;
      continue;
    }
    if (two === "sh") {
      warnings.push({ index: origin[i]!, char: "sh", message: "'sh' written as \u07DB (s): check." });
      out += "\u07DB";
      i += 2;
      continue;
    }
    if (c === "ŋ") {
      warnings.push({ index: origin[i]!, char: c, message: "'ŋ' written as \u07D2: check." });
      out += SYLLABIC_N;
      i++;
      continue;
    }
    if (c in LATIN_CONSONANTS) {
      out += LATIN_CONSONANTS[c];
      i++;
      continue;
    }
    if (c in PUNCT) {
      out += PUNCT[c];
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
    out += c;
    i++;
  }

  if (opts.digits) out = toNkoDigits(out);
  return { text: out.normalize("NFC"), warnings, missingTones };
}

/** Latin Bambara → N'Ko (assisted mode, see toNkoDetailed). */
export function toNko(source: string, options: ToNkoOptions = {}): string {
  return toNkoDetailed(source, options).text;
}
