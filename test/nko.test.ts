import { describe, expect, it } from "vitest";
import {
  containsNko,
  isNko,
  isolateRtl,
  stripDiacritics,
  stripTones,
  toLatin,
  toLatinDetailed,
  toLatinDigits,
  toNko,
  toNkoDetailed,
  toNkoDigits,
} from "../src/index.js";

describe("text utilities", () => {
  it("detects N'Ko", () => {
    expect(containsNko("Le mot ߒߞߏ")).toBe(true);
    expect(containsNko("bamanankan")).toBe(false);
    expect(isNko("ߒߞߏ ߸ ߓߡߊߣߊ߲")).toBe(true);
    expect(isNko("ߒߞߏ nko")).toBe(false);
    expect(isNko("123")).toBe(false);
  });

  it("converts digits both ways", () => {
    expect(toNkoDigits("1949")).toBe("߁߉߄߉");
    expect(toLatinDigits("߁߉߄߉")).toBe("1949");
  });

  it("strips tones but keeps nasalization", () => {
    expect(stripTones("ߓߊ߫ߞߊ߲߬")).toBe("ߓߊߞߊ߲");
    expect(stripDiacritics("ߓߊ߫ߞߊ߲߬")).toBe("ߓߊߞߊ");
  });

  it("wraps text in RTL isolates", () => {
    expect(isolateRtl("ߒߞߏ")).toBe("\u2067ߒߞߏ\u2069");
  });
});

describe("toLatin", () => {
  it("reads the syllabic n", () => {
    expect(toLatin("ߒߞߏ")).toBe("nko");
  });

  it("restores the vowel N'Ko does not repeat", () => {
    expect(toLatin("ߓߡߊߣߊ߲")).toBe("bamanan");
    expect(toLatin("ߓߡߊߣߊ߲ߞߊ߲")).toBe("bamanankan");
  });

  it("writes tones as accents on request", () => {
    expect(toLatin("ߓߊ߫", { tones: "accents" })).toBe("bá");
    expect(toLatin("ߓߊ߬", { tones: "accents" })).toBe("bà");
    expect(toLatin("ߓߊ߰", { tones: "accents" })).toBe("bàa");
    expect(toLatin("ߓߊ", { tones: "accents", markFalling: true })).toBe("bâ");
  });

  it("warns on letters with several readings", () => {
    // ߜ is used for jɛ́, gɛ̀lɛn and woló in Bambara.
    const r = toLatinDetailed("ߜߏ߬ߟߏ");
    expect(r.text).toBe("golo");
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]!.char).toBe("ߜ");
  });

  it("converts punctuation and digits", () => {
    expect(toLatin("ߒߞߏ߸ ߁߉߄߉߹")).toBe("nko, 1949!");
  });
});

describe("toNko (assisted)", () => {
  it("writes the syllabic n", () => {
    expect(toNko("n")).toBe("ߒ");
    expect(toNko("n ka")).toBe("ߒ ߞߊ");
  });

  it("writes nasal vowels and counts missing tones", () => {
    const r = toNkoDetailed("bamanankan");
    expect(r.text).toBe("ߓߊߡߊߣߊ߲ߞߊ߲");
    expect(r.missingTones).toBe(4);
  });

  it("converts tones given as accents", () => {
    expect(toNko("bá")).toBe("ߓߊ߫");
    expect(toNko("bàa")).toBe("ߓߊ߰");
    expect(toNkoDetailed("bá").missingTones).toBe(0);
  });

  it("handles ɲ / ny and ɛ, ɔ", () => {
    expect(toNko("ɲɛ")).toBe("ߢߍ");
    expect(toNko("nyɛ")).toBe("ߢߍ");
    expect(toNko("dɔ")).toBe("ߘߐ");
  });

  it("round-trips when tones are given", () => {
    const latin = "bámànànkàn";
    expect(toLatin(toNko(latin), { tones: "accents" })).toBe(latin.normalize("NFC"));
  });

  it("warns on letters it cannot write", () => {
    const r = toNkoDetailed("zan");
    expect(r.warnings.some((w) => w.char === "z")).toBe(true);
  });
});

describe("warning indices", () => {
  it("toLatin points at the letter, not at its marks", () => {
    // ߜ + double dot above: the warning is about ߜ at index 0.
    const r = toLatinDetailed("ߜ߳ߊ");
    expect(r.warnings[0]!.index).toBe(0);
    // ߓ ߊ ߫ space ߜ: ߜ is the 5th code point.
    expect(toLatinDetailed("ߓߊ߫ ߜߏ").warnings[0]!.index).toBe(4);
  });

  it("toNko counts positions in the NFC text, not in its decomposition", () => {
    // "bá z": á is one code point in NFC, so z is at index 3.
    const r = toNkoDetailed("bá z");
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]!.index).toBe(3);
    expect(toNkoDetailed("BÁ Z").warnings[0]!.index).toBe(3);
  });

  it("toNko long vowel warning points at the vowel", () => {
    const r = toNkoDetailed("baa");
    expect(r.warnings[0]!.index).toBe(1);
  });
});

describe("round trips", () => {
  it("every Latin consonant survives Latin → N'Ko → Latin", () => {
    for (const c of "bptjcdrsfklmɲnhwy") {
      expect(toLatin(toNko(`${c}a`))).toBe(`${c}a`);
    }
  });

  it("common Bambara words survive Latin → N'Ko → Latin", () => {
    // Everyday words in the official Latin orthography, written without
    // tones as they usually are. This checks the two converters agree; it
    // does not claim how a fluent writer would spell them in N'Ko.
    const words = [
      "i ni ce",
      "i ni sogoma",
      "bamanankan",
      "mali",
      "dugu",
      "muso",
      "cɛ",
      "ji",
      "mɔgɔ",
      "denmisɛn",
      "kɔnɔ",
      "jamana",
      "sɛbɛn",
    ];
    for (const w of words) {
      expect(toLatin(toNko(w))).toBe(w);
    }
  });

  it("a long vowel without a tone loses its length, with a warning", () => {
    // N'Ko writes length with the long tone marks, so without a tone
    // "baara" cannot keep its long vowel.
    const r = toNkoDetailed("baara");
    expect(toLatin(r.text)).toBe("bara");
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]!.char).toBe("a");
  });

  it("common words round-trip with tones written as accents", () => {
    for (const w of ["bámànànkàn", "dúgú", "mùsó", "báara"]) {
      const nfc = w.normalize("NFC");
      expect(toLatin(toNko(nfc), { tones: "accents" })).toBe(nfc);
    }
  });
});
