/**
 * N'Ko characters (Unicode block U+07C0–U+07FF) and their Latin
 * correspondences in the Bambara (Bamanankan) orthography.
 *
 * Sources: Unicode code chart U+07C0, W3C N'Ko notes (r12a).
 * The Latin values follow the official Malian orthography.
 * Every row should be checked by fluent N'Ko writers: open an issue
 * if something is wrong.
 */

export const NKO_RANGE_START = 0x07c0;
export const NKO_RANGE_END = 0x07ff;

/** Vowels: N'Ko → Latin. */
export const VOWELS: Readonly<Record<string, string>> = {
  "\u07CA": "a", // ߊ
  "\u07CB": "e", // ߋ
  "\u07CC": "i", // ߌ
  "\u07CD": "ɛ", // ߍ
  "\u07CE": "u", // ߎ
  "\u07CF": "o", // ߏ
  "\u07D0": "ɔ", // ߐ
};

/** Consonants: N'Ko → Latin. */
export const CONSONANTS: Readonly<Record<string, string>> = {
  "\u07D3": "b", // ߓ
  "\u07D4": "p", // ߔ
  "\u07D5": "t", // ߕ
  "\u07D6": "j", // ߖ
  "\u07D7": "c", // ߗ
  "\u07D8": "d", // ߘ
  "\u07D9": "r", // ߙ
  "\u07DA": "rr", // ߚ
  "\u07DB": "s", // ߛ
  "\u07DC": "g", // ߜ  (gb in Maninka; read g in Bambara)
  "\u07DD": "f", // ߝ
  "\u07DE": "k", // ߞ
  "\u07DF": "l", // ߟ
  "\u07E0": "n", // ߠ  na woloso
  "\u07E1": "m", // ߡ
  "\u07E2": "ɲ", // ߢ
  "\u07E3": "n", // ߣ
  "\u07E4": "h", // ߤ
  "\u07E5": "w", // ߥ
  "\u07E6": "y", // ߦ
  "\u07E7": "ɲ", // ߧ  nya woloso
  "\u07E8": "j", // ߨ  jona ja (rare)
  "\u07E9": "c", // ߩ  jona cha (rare)
  "\u07EA": "r", // ߪ  jona ra (rare)
};

/** Syllabic nasal ߒ (n'ko, "I"). */
export const SYLLABIC_N = "\u07D2";

/** Dagbasinna ߑ: explicitly marks the absence of a vowel. */
export const DAGBASINNA = "\u07D1";

/** Letters whose Latin reading depends on dialect or context. */
export const AMBIGUOUS_LETTERS: ReadonlySet<string> = new Set([
  "\u07DC", // ߜ  g / gb / w (e.g. jɛ́, gɛ̀lɛn, woló share it)
  "\u07E8",
  "\u07E9",
  "\u07EA",
]);

export type Tone = "high" | "low" | "rising" | "falling";

export interface ToneMark {
  tone: Tone;
  long: boolean;
}

/** Combining tone marks. A vowel with no mark is short and falling. */
export const TONE_MARKS: Readonly<Record<string, ToneMark>> = {
  "\u07EB": { tone: "high", long: false }, // ߫
  "\u07EC": { tone: "low", long: false }, // ߬
  "\u07ED": { tone: "rising", long: false }, // ߭
  "\u07EE": { tone: "falling", long: true }, // ߮
  "\u07EF": { tone: "high", long: true }, // ߯
  "\u07F0": { tone: "low", long: true }, // ߰
  "\u07F1": { tone: "rising", long: true }, // ߱
};

/** Combining nasalization mark ߲. */
export const NASALIZATION = "\u07F2";

/** Combining double dot above ߳ (used for borrowed sounds). */
export const DOUBLE_DOT_ABOVE = "\u07F3";

/** Punctuation and symbols: N'Ko → Latin. */
export const PUNCTUATION: Readonly<Record<string, string>> = {
  "\u07F4": "'", // ߴ high tone apostrophe
  "\u07F5": "'", // ߵ low tone apostrophe
  "\u07F8": ",", // ߸ comma
  "\u07F9": "!", // ߹ exclamation mark
  "\u060C": ",", // ، Arabic comma, used in N'Ko text
  "\u061B": ";", // ؛ Arabic semicolon
  "\u061F": "?", // ؟ Arabic question mark
  "\u2E1C": "«", // ⸜ left low paraphrase bracket
  "\u2E1D": "»", // ⸝ right low paraphrase bracket
};

/** Characters that carry no Latin equivalent and are dropped. */
export const DROPPED: ReadonlySet<string> = new Set([
  "\u07FA", // ߺ lajanyalan (elongation)
  "\u07FD", // ߽ dantayalan
]);

/** Latin combining accents used to write tones. */
export const LATIN_TONE_ACCENTS: Readonly<Record<Tone, string>> = {
  high: "\u0301", // á
  low: "\u0300", // à
  rising: "\u030C", // ǎ
  falling: "\u0302", // â
};
