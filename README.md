# nko-kit ߒߞߏ

[![CI](https://github.com/MomoOuologuem/nko-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/MomoOuologuem/nko-kit/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/nko-kit.svg)](https://www.npmjs.com/package/nko-kit)

Boîte à outils TypeScript pour le N'Ko et le bambara : passer du N'Ko à l'alphabet latin et inversement, gérer les tons, les chiffres et l'affichage de droite à gauche. Zéro dépendance.

*A TypeScript toolkit for N'Ko and Bambara: N'Ko ↔ Latin transliteration, tones, digits and right-to-left display. Zero dependencies. [English below](#english).*

> ⚠️ **Version 0.3, à relire par des personnes qui écrivent le N'Ko.** Les tables de correspondance viennent du standard Unicode et des notes du W3C. Si vous voyez une erreur, [ouvrez une issue](https://github.com/MomoOuologuem/nko-kit/issues) : c'est la contribution la plus utile.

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
  toLatin, toNko, toNkoDetailed, untonedWords,
  isNko, toNkoDigits, isolateRtl, searchKey, textDirection,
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
toNko("I ka %1$s wele");       // "ߌ ߞߊ %1$s ߥߋߟߋ" : la variable reste intacte
toNko("Muso", { lexicon: { muso: "mùsó" } }); // "ߡߎ߬ߛߏ߫" : tons donnés par le lexique
untonedWords("I ka muso wele"); // ["i", "ka", "muso", "wele"] : mots encore sans tons

searchKey("ߓߡߊߣߊ߲ߞߊ߲");       // "bamanankan"
searchKey("Bámànànkàn");       // "bamanankan" : même clé dans les deux écritures
textDirection("ߒߞߏ");          // "rtl"

isNko("ߒߞߏ");                 // true
toNkoDigits("1949");          // "߁߉߄߉"
isolateRtl("ߒߞߏ");            // texte entouré d'isolats RTL pour l'affichage
```

## Ce qu'il faut savoir

**Les tons.** Le N'Ko note obligatoirement les tons, alors que le bambara en alphabet latin ne les écrit presque jamais. `toNko` ne peut donc pas deviner les tons : il convertit ceux qui sont écrits avec des accents (á haut, à bas, ǎ montant, â descendant) ou donnés par l'option `lexicon`, et compte les autres dans `missingTones`, pour qu'une personne les complète. Voir [Tons et lexique](#tons-et-lexique).

**La voyelle non répétée.** En N'Ko, quand deux syllabes qui se suivent ont la même voyelle, on n'écrit la voyelle qu'une fois : ߓߡߊߣߊ߲ se lit « bamanan ». `toLatin` restitue cette voyelle. `toNko` écrit toutes les voyelles par défaut. Avec `elideVowels: true`, il applique la règle telle que la décrivent les notes de r12a : « bolo » donne ߓߟߏ, mais « fafa » garde ses deux voyelles, car les deux consonnes sont identiques. Là où la source ne dit rien (tons différents, voyelles nasales ou longues), il garde la voyelle. Sans tons, il signale par un avertissement que les deux tons pourraient différer.

**Les lettres à plusieurs lectures.** Certaines lettres se lisent différemment selon le dialecte. Par exemple, ߜ sert pour *jɛ́*, *gɛ̀lɛn* et *woló* en bambara. `toLatinDetailed` renvoie un avertissement dans ce cas.

**L'ancienne orthographe.** Des textes plus anciens écrivent è pour ɛ et ò pour ɔ. Avec `legacyLatin: true`, `toNko` les lit ainsi. L'accent grave sur e et o ne marque alors plus un ton bas.

**La recherche.** `searchKey` donne la même clé à un mot, qu'il soit écrit en N'Ko ou en latin, avec ou sans tons, avec ɛ, ɔ, ɲ ou avec e, o, ny. Comparez la clé de la recherche à celle du texte, jamais les textes eux-mêmes.

**L'affichage.** `textDirection` indique si un texte se lit de droite à gauche, comme `dir="auto"` en HTML : utile pour aligner une bulle de discussion. Les chiffres N'Ko s'écrivent eux aussi de droite à gauche. `isolateRtl` empêche un mot en N'Ko de bousculer la phrase en français qui l'entoure.

## Textes d'application : variables et balises

Les textes d'une application contiennent des parties que le programme remplit ou interprète. `toNko` les laisse intactes (option `placeholders`, vraie par défaut) :

- les variables printf : `%s`, `%d`, `%1$s`, `%@`, `%.2f`, `%%`, ainsi que `%(nom)s` et `%{nom}` ;
- les accolades qui contiennent un nom, un nombre ou un format : `{{nom}}`, `{0}`, `{nom}`, `{ $nom }`, `{0:N2}` ;
- les séquences d'échappement : `\n`, `\'`, `\"`, `\\` et `\uXXXX` ;
- les balises et les commentaires XML ou HTML (`<b>`, `<xliff:g>`, `<!-- … -->`) et les entités (`&amp;`) ;
- les liens et les adresses e-mail.

```ts
toNko("I ka %1$s wele");  // "ߌ ߞߊ %1$s ߥߋߟߋ"
toNko("<b>muso</b>");     // "<b>ߡߎߛߏ</b>"
toNko("Gundo ka SMS ci", { keep: ["Gundo", /\b[A-Z]{2,}\b/] }); // "Gundo ߞߊ SMS ߗߌ"
```

Les chiffres de ces parties restent en 0-9. Un signe % suivi d'une espace, comme dans « 20 % jɛgɛ », n'est pas une variable : le texte autour est converti normalement. L'option `keep` ajoute d'autres textes à laisser tels quels, comme un nom de marque ou un sigle. Une chaîne y est cherchée telle quelle, sans caractère spécial.

**Limite.** Les messages ICU `plural` et `select` ne sont pas reconnus : leurs mots-clés seraient convertis. Convertissez chaque sous-message à part. Avec `placeholders: false`, `toNko` se comporte comme dans la version 0.2.

## Tons et lexique

`nko-kit` ne devine jamais un ton et n'embarque pas de dictionnaire. Les tons viennent des accents écrits dans le texte ou de l'option `lexicon`, un tableau que vous remplissez avec des personnes qui parlent bambara. Chaque mot y est écrit sans tons. Il reçoit soit le même mot avec ses tons, soit son écriture en N'Ko, utilisée telle quelle.

```ts
const lexicon = { muso: "mùsó" }; // tons tirés des notes de r12a sur le bambara

toNkoDetailed("Muso ni cɛ", { lexicon });
// { text: "ߡߎ߬ߛߏ߫ ߣߌ ߗߍ", missingTones: 2, warnings: [] }
untonedWords("Muso ni cɛ", { lexicon }); // ["ni", "cɛ"]
```

`untonedWords` donne les mots distincts qui restent sans tons, dans l'ordre où ils apparaissent, sans les variables ni les balises. Pour traduire une application :

1. Passez ses textes à `untonedWords`, par exemple réunis avec `join("\n")`, pour obtenir la liste des mots à compléter.
2. Une personne qui parle bambara écrit les tons de chaque mot, une seule fois.
3. Ajoutez ces mots au lexique. `missingTones` et `untonedWords` montrent ce qui reste.

Les clés se comparent sans majuscules ni accents de ton : la clé « muso » sert pour « Muso » comme pour « MUSO ». Un mot du texte qui porte déjà des tons garde les siens. Avec `legacyLatin`, les è et ò du texte sont lus ɛ et ɔ avant la recherche, mais les valeurs du lexique s'écrivent toujours dans l'orthographe actuelle. Le lexique donne une seule valeur par mot : si un mot change de tons selon le sens, écrivez ses tons dans le texte. Créez le lexique une fois et ne le modifiez plus, car `nko-kit` garde sa version normalisée.

## API

| Fonction | Rôle |
|---|---|
| `toLatin(texte, options?)` | N'Ko → latin. `tones: "none"` (défaut) ou `"accents"` |
| `toLatinDetailed(texte, options?)` | Pareil, avec la liste des avertissements |
| `toNko(texte, options?)` | Latin → N'Ko, mode assisté (options ci-dessous) |
| `toNkoDetailed(texte, options?)` | Pareil, avec `missingTones` et les avertissements |
| `untonedWords(texte, options?)` | Les mots qui restent sans tons, à faire compléter |
| `searchKey(texte)` | Clé de recherche commune au N'Ko et au latin |
| `textDirection(texte)` | `"rtl"`, `"ltr"` ou `"neutral"`, d'après le premier caractère fort |
| `isNko(texte)`, `containsNko(texte)` | Détection du N'Ko |
| `stripTones(texte)`, `stripDiacritics(texte)` | Retire les tons (et la nasalisation), utile pour la recherche |
| `normalizeNko(texte)` | Remet les signes combinés dans l'ordre canonique |
| `toLatinDigits`, `toNkoDigits` | Chiffres N'Ko ↔ 0-9 |
| `isolateRtl(texte)` | Affichage correct du N'Ko au milieu d'un texte en français |

Options de `toNko`, `toNkoDetailed` et `untonedWords` :

| Option | Défaut | Rôle |
|---|---|---|
| `placeholders` | `true` | Laisse intacts les variables, balises, échappements et liens |
| `keep` | `[]` | D'autres textes à laisser intacts : chaînes ou expressions régulières |
| `lexicon` | aucun | Les tons des mots, fournis par des personnes qui les connaissent |
| `elideVowels` | `false` | Règle de la voyelle non répétée |
| `legacyLatin` | `false` | Lit è et ò comme ɛ et ɔ |
| `digits` | `true` | Écrit 0-9 en chiffres N'Ko |

## Feuille de route

- [ ] Relecture complète des tables par des personnes qui écrivent le N'Ko
- [x] Appliquer la règle de la voyelle non répétée dans `toNko` (option `elideVowels`, à faire valider)
- [x] Laisser intactes les variables et les balises des textes d'application (`placeholders`, `keep`)
- [x] Tons fournis par l'application (`lexicon`) et liste des mots à compléter (`untonedWords`)
- [ ] Messages ICU `plural` et `select`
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
- App strings: by default, `toNko` leaves untouched what a program fills in or reads: printf variables (`%1$s`, `%@`, `%%`), `{{name}}`, `{0}`, escapes such as `\n`, XML/HTML tags, entities, links and e-mail addresses. `keep` adds your own, such as brand names. ICU plural and select messages are not recognised.
- Tones: nko-kit never guesses a tone and ships no dictionary. `lexicon` takes tones from people who know them (`{ muso: "mùsó" }`), and `untonedWords` lists the distinct words still without tones, to hand to a Bambara speaker.
- `searchKey` gives the same search key to N'Ko and Latin spellings, with or without tones; `textDirection` tells whether a text runs right-to-left, like `dir="auto"`.
- Helpers for detection, tone stripping, digits and RTL isolation.
- Works with `import` (ESM) and `require` (CommonJS).

This is version 0.3. The tables come from the Unicode standard and W3C notes and **need review by fluent N'Ko writers**. Issues and pull requests are very welcome.

## Licence

MIT © Hamed Domo Ouologuem
