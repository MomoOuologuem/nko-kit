# nko-kit ߒߞߏ

[![CI](https://github.com/MomoOuologuem/nko-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/MomoOuologuem/nko-kit/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/nko-kit.svg)](https://www.npmjs.com/package/nko-kit)

Boîte à outils TypeScript pour le N'Ko et le bambara : passer du N'Ko à l'alphabet latin et inversement, gérer les tons, les chiffres et l'affichage de droite à gauche. Zéro dépendance.

*A TypeScript toolkit for N'Ko and Bambara: N'Ko ↔ Latin transliteration, tones, digits and right-to-left display. Zero dependencies. [English below](#english).*

> ⚠️ **Version 0.1, à relire par des personnes qui écrivent le N'Ko.** Les tables de correspondance viennent du standard Unicode et des notes du W3C. Si vous voyez une erreur, [ouvrez une issue](https://github.com/MomoOuologuem/nko-kit/issues) : c'est la contribution la plus utile.

## Pourquoi

Le N'Ko est très utilisé en ligne, notamment dans les groupes WhatsApp et Telegram, mais les développeurs ont peu d'outils pour le manipuler. `nko-kit` veut rendre le N'Ko aussi simple à gérer dans une application que l'alphabet latin.

## Installation

```bash
npm install nko-kit
```

## Utilisation

```ts
import { toLatin, toNko, toNkoDetailed, isNko, toNkoDigits, isolateRtl } from "nko-kit";

toLatin("ߒߞߏ");               // "nko"
toLatin("ߓߡߊߣߊ߲ߞߊ߲");          // "bamanankan"  (la voyelle non répétée est restituée)
toLatin("ߓߊ߰", { tones: "accents" }); // "bàa"

toNko("bá");                  // "ߓߊ߫"
toNkoDetailed("bamanankan");
// { text: "ߓߊߡߊߣߊ߲ߞߊ߲", missingTones: 4, warnings: [] }

isNko("ߒߞߏ");                 // true
toNkoDigits("1949");          // "߁߉߄߉"
isolateRtl("ߒߞߏ");            // texte entouré d'isolats RTL pour l'affichage
```

## Ce qu'il faut savoir

**Les tons.** Le N'Ko note obligatoirement les tons, alors que le bambara en alphabet latin ne les écrit presque jamais. `toNko` ne peut donc pas deviner les tons : il convertit ceux qui sont écrits avec des accents (á haut, à bas, ǎ montant, â descendant) et compte les autres dans `missingTones`, pour qu'une personne les complète.

**La voyelle non répétée.** En N'Ko, quand deux syllabes qui se suivent ont la même voyelle, on n'écrit la voyelle qu'une fois : ߓߡߊߣߊ߲ se lit « bamanan ». `toLatin` restitue cette voyelle. `toNko` écrit pour l'instant toutes les voyelles.

**Les lettres à plusieurs lectures.** Certaines lettres se lisent différemment selon le dialecte. Par exemple, ߜ sert pour *jɛ́*, *gɛ̀lɛn* et *woló* en bambara. `toLatinDetailed` renvoie un avertissement dans ce cas.

## API

| Fonction | Rôle |
|---|---|
| `toLatin(texte, options?)` | N'Ko → latin. `tones: "none"` (défaut) ou `"accents"` |
| `toLatinDetailed(texte, options?)` | Pareil, avec la liste des avertissements |
| `toNko(texte, options?)` | Latin → N'Ko, mode assisté |
| `toNkoDetailed(texte, options?)` | Pareil, avec `missingTones` et les avertissements |
| `isNko(texte)`, `containsNko(texte)` | Détection du N'Ko |
| `stripTones(texte)`, `stripDiacritics(texte)` | Retire les tons (et la nasalisation), utile pour la recherche |
| `normalizeNko(texte)` | Remet les signes combinés dans l'ordre canonique |
| `toLatinDigits`, `toNkoDigits` | Chiffres N'Ko ↔ 0-9 |
| `isolateRtl(texte)` | Affichage correct du N'Ko au milieu d'un texte en français |

## Feuille de route

- [ ] Relecture complète des tables par des personnes qui écrivent le N'Ko
- [ ] Appliquer la règle de la voyelle non répétée dans `toNko`
- [ ] Composant React de clavier N'Ko
- [ ] Dictionnaire de tons pour les mots courants (licence des sources à vérifier)
- [ ] Prise en charge du maninka et du dioula

## Contribuer

Les contributions sont les bienvenues, surtout de la part des personnes qui lisent et écrivent le N'Ko. Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Sources

- [Tableau Unicode du bloc N'Ko (U+07C0–U+07FF)](https://unicode.org/charts/PDF/U07C0.pdf)
- [Notes sur l'orthographe N'Ko, r12a / W3C](https://r12a.github.io/scripts/nko/nqo.html)
- [Notes sur l'orthographe bambara en alphabet latin, r12a](https://r12a.github.io/scripts/latn/bm)
- [N'Ko Script Resources, W3C](https://www.w3.org/International/afrlreq/nko/)

---

## English

`nko-kit` is a zero-dependency TypeScript toolkit for N'Ko and Bambara.

- `toLatin` converts N'Ko to Latin Bambara, restoring the vowel N'Ko does not repeat (ߓߡߊߣߊ߲ → *bamanan*), with tones dropped or written as accents.
- `toNko` converts Latin Bambara to N'Ko in **assisted mode**: Latin Bambara rarely writes tones, so tones given as accents are converted and the others are counted in `missingTones` for a human to add.
- Helpers for detection, tone stripping, digits and RTL isolation.

This is version 0.1. The tables come from the Unicode standard and W3C notes and **need review by fluent N'Ko writers**. Issues and pull requests are very welcome.

## Licence

MIT © Hamed Domo Ouologuem
