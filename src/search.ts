import { toLatin } from "./toLatin.js";

/** Letters folded to what a keyboard without them would type. */
const FOLD: Readonly<Record<string, string>> = {
  "ɛ": "e",
  "ɔ": "o",
  "ɲ": "ny",
  "ŋ": "ng",
};

/**
 * A plain key for searching Bambara text whatever its script or spelling.
 *
 * N'Ko is first read as Latin (with `toLatin`). Then tones, accents and
 * case are dropped, ɛ → e, ɔ → o, ɲ → ny, ŋ → ng, apostrophes vanish and
 * every other run of characters that are not letters or digits becomes
 * one space. Compare keys, never raw text:
 *
 *   searchKey("ߓߡߊߣߊ߲ߞߊ߲") === "bamanankan"
 *   searchKey("Bámànànkàn") === "bamanankan"
 *   searchKey("ɲɔgɔn")      === "nyogon"
 */
export function searchKey(text: string): string {
  return toLatin(text)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[ɛɔɲŋ]/gu, (ch) => FOLD[ch]!)
    .replace(/['`\u00B4\u2018\u2019\u02BC]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
