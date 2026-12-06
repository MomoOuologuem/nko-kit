# Journal des versions

## 0.2.0 (pas encore publiée)

### Nouveautés

- `searchKey(texte)` : une clé de recherche commune au N'Ko et au latin. Sans tons ni accents, avec ɛ → e, ɔ → o, ɲ → ny et ŋ → ng.
- `textDirection(texte)` : `"rtl"`, `"ltr"` ou `"neutral"` d'après le premier caractère fort, comme `dir="auto"` en HTML.
- `toNko`, option `elideVowels` : règle de la voyelle non répétée (issue #3), d'après les notes de r12a sur l'orthographe N'Ko. Elle reste prudente là où la source ne dit rien.
- `toNko`, option `legacyLatin` : lit l'ancienne orthographe è → ɛ et ò → ɔ (issue #4).
- Le paquet se charge aussi avec `require` (CommonJS), en plus de `import` (ESM). Jest et les scripts Node en CommonJS peuvent donc l'utiliser.
- `sideEffects: false`, pour que les bundlers puissent retirer le code inutilisé.

### Corrections

- Position (`index`) des avertissements : `toLatin` désigne la lettre et non son dernier signe, et `toNko` compte les positions dans le texte normalisé en NFC.

### Projet

- Intégration continue sur Node 18, 20 et 22, avec une vérification du paquet compilé (`npm run test:dist`).
- Lien corrigé vers les notes de r12a sur l'orthographe N'Ko, qui ont changé d'adresse.

## 0.1.0 (6 décembre 2026)

- Première version publiée.
