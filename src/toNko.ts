import { NASALIZATION, SYLLABIC_N, type Tone } from "./chars.js";
import { protectedRanges } from "./protect.js";
import { containsNko, toNkoDigits } from "./text.js";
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
  /**
   * Leave untouched what an application inserts or reads in its texts:
   * printf variables (%s, %1$s, %@, %.2f, %%), %(name)s, %{name},
   * {{name}}, braces holding a name, a number or a format ({0}, {name},
   * { $name }, {0:N2}), escapes (backslash n, backslash quote, backslash
   * u00A0), XML/HTML tags and comments, entities (&amp;), links and e-mail
   * addresses. Digits inside them stay 0-9. Default true.
   *
   * A percent sign followed by a space ("20 % jɛgɛ") is text. ICU plural
   * and select messages are not recognised: convert each sub-message.
   */
  placeholders?: boolean;
  /**
   * More things to leave untouched, such as brand names or acronyms:
   * `keep: ["Gundo", /\b[A-Z]{2,}\b/]`. Strings match exactly.
   */
  keep?: ReadonlyArray<string | RegExp>;
  /**
   * Tones supplied by people who know them, since nko-kit never guesses
   * one: each word as written without tones → the same word with tone
   * accents (á high, à low, ǎ rising, â falling), or its N'Ko spelling,
   * used as is.
   * `lexicon: { muso: "mùsó" }`.
   *
   * Keys match without case or tone accents; with `legacyLatin`, è and ò
   * in the text are read as ɛ and ɔ before the lookup. A word that already
   * has tone accents in the text keeps its own. Values are read in the
   * current orthography, even with `legacyLatin`. nko-kit keeps the
   * normalized lexicon per object: build it once and do not change it.
   */
  lexicon?: Readonly<Record<string, string>>;
}

export interface ToNkoResult {
  text: string;
  warnings: Warning[];
  /**
   * Number of vowels written without a tone mark because neither the
   * Latin text nor the lexicon gave the tone. A fluent writer has to add
   * them (see `untonedWords`).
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
  "?": "؟",
  ";": "؛",
};

const GRAVE = "\u0300";

const ACCENT_TONES: Readonly<Record<string, Tone>> = {
  "\u0301": "high",
  [GRAVE]: "low",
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

type Resolved = {
  digits: boolean;
  elideVowels: boolean;
  legacyLatin: boolean;
  placeholders: boolean;
  keep: ReadonlyArray<string | RegExp>;
  lexicon: Readonly<Record<string, string>> | undefined;
};

const resolve = (o: ToNkoOptions): Resolved => ({
  digits: o.digits ?? true,
  elideVowels: o.elideVowels ?? false,
  legacyLatin: o.legacyLatin ?? false,
  placeholders: o.placeholders ?? true,
  keep: o.keep ?? [],
  lexicon: o.lexicon,
});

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
 * Converts one run of Latin text, letter by letter. `offset` is the
 * position of the run in the whole NFC text, in code points.
 */
function convertRun(source: string, opts: Resolved, offset: number): ToNkoResult {
  // Work on decomposed, lower-case text so accents can be read as tone
  // marks, but remember where each piece came from in the NFC text so
  // warning indices match what toLatinDetailed reports.
  const chars: string[] = [];
  const origin: number[] = [];
  Array.from(source.normalize("NFC")).forEach((ch, pos) => {
    for (const piece of ch.normalize("NFD").toLowerCase()) {
      chars.push(piece);
      origin.push(offset + pos);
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
      units.push({ kind: "consonant", nko: "\u07E2" });
      i += 2;
      continue;
    }
    if (two === "rr") {
      units.push({ kind: "consonant", nko: "\u07DA" });
      i += 2;
      continue;
    }
    if (two === "gb") {
      units.push({ kind: "consonant", nko: "\u07DC" });
      i += 2;
      continue;
    }
    if (two === "sh") {
      warnings.push({ index: origin[i]!, char: "sh", message: "'sh' written as \u07DB (s): check." });
      units.push({ kind: "consonant", nko: "\u07DB" });
      i += 2;
      continue;
    }
    if (c === "ŋ") {
      warnings.push({ index: origin[i]!, char: c, message: "'ŋ' written as \u07D2: check." });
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
  return { text: out.normalize("NFC"), warnings, missingTones };
}

/** A run of letters, with their combining accents. */
const WORD = /[\p{L}\p{M}]+/gu;
const TONE_ACCENTS = new RegExp(`[${Object.keys(ACCENT_TONES).join("")}]`, "g");
const LEGACY_VOWEL = new RegExp(`([eoEO])${GRAVE}`, "g");

/** True if the word carries a tone accent (with legacyLatin, è and ò do not). */
function hasToneAccent(word: string, legacyLatin: boolean): boolean {
  let s = word.normalize("NFD");
  if (legacyLatin) s = s.replace(LEGACY_VOWEL, "$1");
  return s.replace(TONE_ACCENTS, "") !== s;
}

/** Lexicon key: lower case, no tone accents; with legacyLatin, è → ɛ, ò → ɔ. */
function wordKey(word: string, legacyLatin: boolean): string {
  let s = word.normalize("NFD").toLowerCase();
  if (legacyLatin) s = s.replace(LEGACY_VOWEL, (_, v: string) => (v === "e" ? "ɛ" : "ɔ"));
  return s.replace(TONE_ACCENTS, "").normalize("NFC");
}

const lexiconTables = new WeakMap<object, Map<string, string>>();

function lexiconTable(lexicon: Readonly<Record<string, string>>): Map<string, string> {
  let table = lexiconTables.get(lexicon);
  if (!table) {
    table = new Map();
    for (const [word, value] of Object.entries(lexicon)) table.set(wordKey(word, false), value);
    lexiconTables.set(lexicon, table);
  }
  return table;
}

type Piece =
  | { kind: "keep"; text: string }
  | { kind: "text"; text: string }
  | { kind: "word"; text: string; key: string; value: string };

/**
 * Cuts NFC text into what stays as is (placeholders, `keep`), words found
 * in the lexicon and the remaining text, in order.
 */
function pieces(text: string, opts: Resolved): Piece[] {
  const out: Piece[] = [];
  const table = opts.lexicon ? lexiconTable(opts.lexicon) : undefined;
  const plain = (part: string) => {
    let last = 0;
    if (table) {
      for (const m of part.matchAll(WORD)) {
        const word = m[0];
        if (hasToneAccent(word, opts.legacyLatin)) continue;
        const key = wordKey(word, opts.legacyLatin);
        const value = table.get(key);
        if (value === undefined) continue;
        if (m.index! > last) out.push({ kind: "text", text: part.slice(last, m.index!) });
        out.push({ kind: "word", text: word, key, value });
        last = m.index! + word.length;
      }
    }
    if (last < part.length) out.push({ kind: "text", text: part.slice(last) });
  };
  let at = 0;
  for (const [start, end] of protectedRanges(text, opts.placeholders, opts.keep)) {
    plain(text.slice(at, start));
    out.push({ kind: "keep", text: text.slice(start, end) });
    at = end;
  }
  plain(text.slice(at));
  return out;
}

/**
 * Latin Bambara → N'Ko, assisted mode.
 *
 * Everyday Latin Bambara does not write tones, but N'Ko must. Tones
 * given as accents (á à ǎ â) or by the lexicon are converted; every other
 * vowel is left unmarked and counted in `missingTones` so a person can
 * finish the job. Variables, markup and links are left as they are (see
 * `placeholders`). All vowels are written in full unless `elideVowels`
 * is set.
 */
export function toNkoDetailed(
  source: string,
  options: ToNkoOptions = {},
): ToNkoResult {
  const opts = resolve(options);
  const warnings: Warning[] = [];
  let missingTones = 0;
  let out = "";
  let offset = 0;
  for (const piece of pieces(source.normalize("NFC"), opts)) {
    if (piece.kind === "keep") {
      out += piece.text;
    } else if (piece.kind === "word" && containsNko(piece.value)) {
      out += piece.value.normalize("NFC");
    } else if (piece.kind === "word") {
      const r = convertRun(piece.value, { ...opts, legacyLatin: false }, offset);
      out += r.text;
      missingTones += r.missingTones;
      // The value is not the source text: point at the start of the word.
      for (const w of r.warnings) warnings.push({ ...w, index: offset });
    } else {
      const r = convertRun(piece.text, opts, offset);
      out += r.text;
      missingTones += r.missingTones;
      warnings.push(...r.warnings);
    }
    offset += Array.from(piece.text).length;
  }
  warnings.sort((a, b) => a.index - b.index);
  return { text: out.normalize("NFC"), warnings, missingTones };
}

/** Latin Bambara → N'Ko (assisted mode, see toNkoDetailed). */
export function toNko(source: string, options: ToNkoOptions = {}): string {
  return toNkoDetailed(source, options).text;
}

/**
 * The distinct words of a Latin Bambara text that `toNko` would still
 * write without a tone, after the lexicon: the list to give someone who
 * speaks Bambara, so each word gets its tones once. Words come as lexicon
 * keys (lower case, no tone accents), in order of first appearance.
 * Variables, markup and words without a vowel are left out.
 *
 *   untonedWords("I ka muso wele, muso!") // ["i", "ka", "muso", "wele"]
 */
export function untonedWords(source: string, options: ToNkoOptions = {}): string[] {
  const opts = resolve(options);
  const found = new Set<string>();
  const untoned = (text: string, o: Resolved) => convertRun(text, o, 0).missingTones > 0;
  for (const piece of pieces(source.normalize("NFC"), opts)) {
    if (piece.kind === "keep") continue;
    if (piece.kind === "word") {
      if (!containsNko(piece.value) && untoned(piece.value, { ...opts, legacyLatin: false })) {
        found.add(piece.key);
      }
      continue;
    }
    for (const m of piece.text.matchAll(WORD)) {
      if (untoned(m[0], opts)) found.add(wordKey(m[0], opts.legacyLatin));
    }
  }
  return [...found];
}
