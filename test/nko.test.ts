import { describe, expect, it } from "vitest";
import {
  containsNko,
  isNko,
  isolateRtl,
  searchKey,
  stripDiacritics,
  stripTones,
  textDirection,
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

describe("searchKey", () => {
  it("gives the same key to N'Ko and Latin spellings", () => {
    // ߓߡߊߣߊ߲ߞߊ߲
    expect(searchKey("\u07D3\u07E1\u07CA\u07E3\u07CA\u07F2\u07DE\u07CA\u07F2")).toBe("bamanankan");
    expect(searchKey("B\u00E1m\u00E0n\u00E0nk\u00E0n")).toBe("bamanankan");
    expect(searchKey("\u07D2\u07DE\u07CF")).toBe(searchKey("N'Ko")); // ߒߞߏ
  });

  it("folds ɛ ɔ ɲ ŋ, case, accents and apostrophes", () => {
    expect(searchKey("ɲɔgɔn")).toBe("nyogon");
    expect(searchKey("Ɲɔgɔn")).toBe("nyogon");
    expect(searchKey("nyɔgɔn")).toBe("nyogon");
    expect(searchKey("ŋɔni")).toBe("ngoni");
    expect(searchKey("s\u00E8b\u00E8n")).toBe(searchKey("sɛbɛn")); // older spelling sèbèn
    expect(searchKey("N\u2019Tillit")).toBe("ntillit");
  });

  it("turns punctuation into single spaces and N'Ko digits into 0-9", () => {
    expect(searchKey("  S\u00E9gou -- Mali! ")).toBe("segou mali");
    // ߒߞߏ߸ ߁߉߄߉߹
    expect(searchKey("\u07D2\u07DE\u07CF\u07F8 \u07C1\u07C9\u07C4\u07C9\u07F9")).toBe("nko 1949");
  });

  it("matches words converted with toNko", () => {
    for (const w of ["mɔgɔ", "denmisɛn", "i ni ce", "sɛbɛn", "bamanankan"]) {
      expect(searchKey(toNko(w))).toBe(searchKey(w));
      expect(searchKey(toNko(w, { elideVowels: true }))).toBe(searchKey(w));
    }
  });
});

describe("textDirection", () => {
  it("reads the first strong character", () => {
    expect(textDirection("\u07D2\u07DE\u07CF")).toBe("rtl"); // ߒߞߏ
    expect(textDirection("nko")).toBe("ltr");
    expect(textDirection("123 \u07D2\u07DE\u07CF")).toBe("rtl");
    expect(textDirection("\u07D2\u07DE\u07CF est du N'Ko")).toBe("rtl");
    expect(textDirection("Le mot \u07D2\u07DE\u07CF")).toBe("ltr");
  });

  it("counts N'Ko and Adlam digits as right-to-left, not 0-9", () => {
    expect(textDirection("\u07C1\u07C9\u07C4\u07C9")).toBe("rtl"); // ߁߉߄߉
    expect(textDirection("\u{1E951}")).toBe("rtl");
    expect(textDirection("1949")).toBe("neutral");
  });

  it("handles other right-to-left scripts", () => {
    expect(textDirection("\u0645\u0631\u062D\u0628\u0627")).toBe("rtl"); // Arabic
    expect(textDirection("\u05E9\u05DC\u05D5\u05DD")).toBe("rtl"); // Hebrew
    expect(textDirection("\u{1E900}\u{1E922}")).toBe("rtl"); // Adlam
  });

  it("skips isolated text and neutral characters", () => {
    expect(textDirection(isolateRtl("\u07D2\u07DE\u07CF") + " est un mot")).toBe("ltr");
    expect(textDirection(isolateRtl("\u07D2\u07DE\u07CF"))).toBe("neutral");
    expect(textDirection("  !? \u{1F642}")).toBe("neutral");
    expect(textDirection("")).toBe("neutral");
    expect(textDirection("\u02C8bolo")).toBe("ltr"); // modifier letter ˈ is neutral
  });

  it("obeys the explicit marks RLM, ALM and LRM", () => {
    expect(textDirection("\u200F123")).toBe("rtl");
    expect(textDirection("\u061C123")).toBe("rtl");
    expect(textDirection("\u200E\u07D2\u07DE\u07CF")).toBe("ltr");
  });
});

describe("toNko option elideVowels", () => {
  it("follows the examples of the source", () => {
    // r12a, N'Ko orthography notes, "Vowel absence": ߓߟߏ is read bolo,
    // and nothing is dropped between two identical consonants (ߝߊߝߊ).
    expect(toNko("bolo", { elideVowels: true })).toBe("\u07D3\u07DF\u07CF");
    expect(toNko("fafa", { elideVowels: true })).toBe("\u07DD\u07CA\u07DD\u07CA");
  });

  it("writes bamanankan the way toLatin reads it", () => {
    // ߓߡߊߣߊ߲ߞߊ߲, the spelling used in the toLatin tests above
    const nko = "\u07D3\u07E1\u07CA\u07E3\u07CA\u07F2\u07DE\u07CA\u07F2";
    expect(toNko("bamanankan", { elideVowels: true })).toBe(nko);
  });

  it("drops a vowel when both tones are known and equal", () => {
    const r = toNkoDetailed("b\u00E1m\u00E1", { elideVowels: true }); // bámá
    expect(r.text).toBe("\u07D3\u07E1\u07CA\u07EB");
    expect(r.warnings).toHaveLength(0);
    expect(r.missingTones).toBe(0);
  });

  it("keeps the vowel when tones differ or only one is known", () => {
    for (const w of ["b\u00E1m\u00E0", "b\u00E1ma", "bam\u00E0"]) {
      expect(toNko(w, { elideVowels: true })).toBe(toNko(w));
    }
  });

  it("warns when it drops a vowel without knowing the tones", () => {
    const r = toNkoDetailed("bolo", { elideVowels: true });
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]!.index).toBe(1);
    expect(r.missingTones).toBe(1);
  });

  it("keeps nasal and long vowels, and does not chain", () => {
    for (const w of ["manan", "baara", "sɛbɛn"]) {
      expect(toNko(w, { elideVowels: true })).toBe(toNko(w));
    }
    // ka-la-ba: only the vowel of "la" goes, before "ba" which keeps its own.
    expect(toNko("kalaba", { elideVowels: true })).toBe("\u07DE\u07CA\u07DF\u07D3\u07CA");
  });

  it("round-trips through toLatin", () => {
    for (const w of ["bolo", "kalaba", "bamanankan", "mɔgɔ", "sɛbɛn", "dugu", "muso", "i ni ce"]) {
      expect(toLatin(toNko(w, { elideVowels: true }))).toBe(w);
    }
    for (const w of ["b\u00F3l\u00F3", "b\u00E0m\u00E0n\u00E0nk\u00E1n"]) {
      const nfc = w.normalize("NFC");
      expect(toLatin(toNko(nfc, { elideVowels: true }), { tones: "accents" })).toBe(nfc);
    }
  });
});

describe("toNko option legacyLatin", () => {
  it("reads the older spellings è and ò as ɛ and ɔ", () => {
    expect(toNko("s\u00E8b\u00E8n", { legacyLatin: true })).toBe(toNko("sɛbɛn"));
    expect(toNko("d\u00F2", { legacyLatin: true })).toBe(toNko("dɔ"));
    expect(toNko("S\u00C8B\u00C8N", { legacyLatin: true })).toBe(toNko("sɛbɛn"));
    expect(toNkoDetailed("s\u00E8b\u00E8n", { legacyLatin: true }).missingTones).toBe(2);
  });

  it("without the option, a grave accent is a low tone", () => {
    expect(toNko("d\u00F2")).toBe("\u07D8\u07CF\u07EC");
  });

  it("still reads other accents as tones", () => {
    expect(toNko("d\u00F3", { legacyLatin: true })).toBe(toNko("d\u00F3"));
    // ò followed by a second grave accent: ɔ with a low tone
    expect(toNko("d\u00F2\u0300", { legacyLatin: true })).toBe(toNko("dɔ\u0300"));
  });

  it("works together with elideVowels", () => {
    expect(toNko("d\u00F2g\u00F2", { legacyLatin: true, elideVowels: true })).toBe(
      toNko("dɔgɔ", { elideVowels: true }),
    );
  });
});
