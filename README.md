# nko-kit ߒߞߏ

[![CI](https://github.com/MomoOuologuem/nko-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/MomoOuologuem/nko-kit/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/nko-kit.svg)](https://www.npmjs.com/package/nko-kit)

Boîte à outils TypeScript pour le N'Ko et le bambara : passer du N'Ko à l'alphabet latin et inversement, gérer les tons, les chiffres et l'affichage de droite à gauche. Zéro dépendance.

*A TypeScript toolkit for N'Ko and Bambara: N'Ko ↔ Latin transliteration, tones, digits and right-to-left display. Zero dependencies. [English below](#english).*

> ⚠️ **Version 0.2, à relire par des personnes qui écrivent le N'Ko.** Les tables de correspondance viennent du standard Unicode et des notes du W3C. Si vous voyez une erreur, [ouvrez une issue](https://github.com/MomoOuologuem/nko-kit/issues) : c'est la contribution la plus utile.

## Pourquoi

Le N'Ko est très utilisé en ligne, notamment dans les groupes WhatsApp et Telegram, mais les développeurs ont peu d'outils pour le manipuler. `nko-kit` veut rendre le N'Ko aussi simple à gérer dans une application que l'alphabet latin.

## Installation

```bash
npm install nko-kit
```

Le paquet se charge avec `import` (ESM) comme avec `require` (CommonJS) et n'utilise aucune API propre à Node.

## Utilisation

```ts
import {
  toLatin, toNko, toNkoDetailed, isNko, toNkoDigits, isolateRtl, searchKey, textDirection,
} from "nko-kit";
// ou, en CommonJS : const { toLatin } = require("nko-kit");

toLatin("ߒߞߏ");               // "nko"
toLatin("ߓߡߊߣߊ߲ߞߊ߲");          // "bamanankan"  (la voyelle non répétée est restituée)
toLatin("ߓߊ߰", { tones: "accents" }); // "bàa"

toNko("bá");                  // "ߓߊ߫"
toNko("bolo", { elideVowels: true });  // "ߓߟߏ" (voyelle non répétée)
toNko("sèbèn", { legacyLatin: true }); // comme toNko("sɛbɛn")
toNkoDetailed("bamanankan");
// { text: "ߓߊߡߊߣߊ߲ߞߊ߲", missingTones: 4, warnings: [] }

searchKey("ߓߡߊߣߊ߲ߞߊ߲");       // "bamanankan"
searchKey("Bámànànkàn");       // "bamanankan" : même clé dans les deux écritures
textDirection("ߒߞߏ");          // "rtl"

isNko("ߒߞߏ");                 // true
toNkoDigits("1949");          // "߁߉߄߉"
isolateRtl("ߒߞߏ");            // texte entouré d'isolats RTL pour l'affichage
```

## Ce qu'il faut savoir

**Les tons.** Le N'Ko note obligatoirement les tons, alors que le bambara en alphabet latin ne les écrit presque jamais. `toNko` ne peut donc pas deviner les tons : il convertit ceux qui sont écrits avec des accents (á haut, à bas, ǎ montant, â descendant) et compte les autres dans `missingTones`, pour qu'une personne les complète.

**La voyelle non répétée.** En N'Ko, quand deux syllabes qui se suivent ont la même voyelle, on n'écrit la voyelle qu'une fois : ߓߡߊߣߊ߲ se lit « bamanan ». `toLatin` restitue cette voyelle. `toNko` écrit toutes les voyelles par défaut. Avec `elideVowels: true`, il applique la règle telle que la décrivent les notes de r12a : « bolo » donne ߓߟߏ, mais « fafa » garde ses deux voyelles, car les deux consonnes sont identiques. Là où la source ne dit rien (tons différents, voyelles nasales ou longues), il garde la voyelle. Sans tons, il signale par un avertissement que les deux tons pourraient différer.

**Les lettres à plusieurs lectures.** Certaines lettres se lisent différemment selon le dialecte. Par exemple, ߜ sert pour *jɛ́*, *gɛ̀lɛn* et *woló* en bambara. `toLatinDetailed` renvoie un avertissement dans ce cas.

**L'ancienne orthographe.** Des textes plus anciens écrivent è pour ɛ et ò pour ɔ. Avec `legacyLatin: true`, `toNko` les lit ainsi. L'accent grave sur e et o ne marque alors plus un ton bas.

**La recherche.** `searchKey` donne la même clé à un mot, qu'il soit écrit en N'Ko ou en latin, avec ou sans tons, avec ɛ, ɔ, ɲ ou avec e, o, ny. Comparez la clé de la recherche à celle du texte, jamais les textes eux-mêmes.

**L'affichage.** `textDirection` indique si un texte se lit de droite à gauche, comme `dir="auto"` en HTML : utile pour aligner une bulle de discussion. Les chiffres N'Ko s'écrivent eux aussi de droite à gauche. `isolateRtl` empêche un mot en N'Ko de bousculer la phrase en français qui l'entoure.

## API

| Fonction | Rôle |
|---|---|
| `toLatin(texte, options?)` | N'Ko → latin. `tones: "none"` (défaut) ou `"accents"` |
| `toLatinDetailed(texte, options?)` | Pareil, avec la liste des avertissements |
| `toNko(texte, options?)` | Latin → N'Ko, mode assisté. Options `elideVowels`, `legacyLatin`, `digits` |
| `toNkoDetailed(texte, options?)` | Pareil, avec `missingTones` et les avertissements |
| `searchKey(texte)` | Clé de recherche commune au N'Ko et au latin |
| `textDirection(texte)` | `"rtl"`, `"ltr"` ou `"neutral"`, d'après le premier caractère fort |
| `isNko(texte)`, `containsNko(texte)` | Détection du N'Ko |
| `stripTones(texte)`, `stripDiacritics(texte)` | Retire les tons (et la nasalisation), utile pour la recherche |
| `normalizeNko(texte)` | Remet les signes combinés dans l'ordre canonique |
| `toLatinDigits`, `toNkoDigits` | Chiffres N'Ko ↔ 0-9 |
| `isolateRtl(texte)` | Affichage correct du N'Ko au milieu d'un texte en français |

## Feuille de route

- [ ] Relecture complète des tables par des personnes qui écrivent le N'Ko
- [x] Appliquer la règle de la voyelle non répétée dans `toNko` (option `elideVowels`, à faire valider)
- [ ] Composant React de clavier N'Ko
- [ ] Dictionnaire de tons pour les mots courants (licence des sources à vérifier)
- [ ] Prise en charge du maninka et du dioula

Les changements de chaque version sont décrits dans [CHANGELOG.md](CHANGELOG.md).

## Contribuer

Les contributions sont les bienvenues, surtout de la part des personnes qui lisent et écrivent le N'Ko. Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Sources

- [Tableau Unicode du bloc N'Ko (U+07C0–U+07FF)](https://unicode.org/charts/PDF/U07C0.pdf)
- [Notes sur l'orthographe N'Ko, r12a / W3C](https://r12a.github.io/scripts/nkoo/nqo.html)
- [Notes sur l'orthographe bambara en alphabet latin, r12a](https://r12a.github.io/scripts/latn/bm)
- [N'Ko Script Resources, W3C](https://www.w3.org/International/afrlreq/nko/)
- [Bambara's Latin Alphabet, An ka taa](https://kalan.ankataa.com/bambara-beg/grammar-i/bambaras-latin-alphabet) (ancienne orthographe è, ò)

---

## English

`nko-kit` is a zero-dependency TypeScript toolkit for N'Ko and Bambara.

- `toLatin` converts N'Ko to Latin Bambara, restoring the vowel N'Ko does not repeat (ߓߡߊߣߊ߲ → *bamanan*), with tones dropped or written as accents.
- `toNko` converts Latin Bambara to N'Ko in **assisted mode**: Latin Bambara rarely writes tones, so tones given as accents are converted and the others are counted in `missingTones` for a human to add.
- `toNko` options: `elideVowels` drops a repeated vowel the N'Ko way ("bolo" → ߓߟߏ), `legacyLatin` reads the older spellings è and ò as ɛ and ɔ.
- `searchKey` gives the same search key to N'Ko and Latin spellings, with or without tones; `textDirection` tells whether a text runs right-to-left, like `dir="auto"`.
- Helpers for detection, tone stripping, digits and RTL isolation.
- Works with `import` (ESM) and `require` (CommonJS).

This is version 0.2. The tables come from the Unicode standard and W3C notes and **need review by fluent N'Ko writers**. Issues and pull requests are very welcome.

## Licence

MIT © Hamed Domo Ouologuem
