# Journal des versions

## 0.3.0 (pas encore publiée)

### Nouveautés

- `toNko` laisse intactes, par défaut, les parties des textes d'application que le programme remplit ou interprète : variables printf (`%s`, `%1$s`, `%@`, `%.2f`, `%%`), `%(nom)s`, `%{nom}`, `{{nom}}`, accolades comme `{0}` ou `{nom}`, séquences d'échappement (`\n`, `\'`, `\uXXXX`), balises et commentaires XML ou HTML, entités, liens et adresses e-mail. Option `placeholders`, vraie par défaut.
- `toNko`, option `keep` : d'autres textes à laisser intacts, comme un nom de marque ou un sigle (chaînes exactes ou expressions régulières).
- `toNko`, option `lexicon` : les tons des mots, fournis par des personnes qui les connaissent. `nko-kit` ne devine toujours aucun ton et n'embarque pas de dictionnaire.
- `untonedWords(texte, options?)` : les mots distincts qui restent sans tons, pour qu'une personne qui parle bambara les complète une seule fois.

### Changement de comportement

- Les variables et les balises ne sont plus converties. `toNko("I ka %1$s wele")` donne `ߌ ߞߊ %1$s ߥߋߟߋ`, alors que la version 0.2 donnait `%߁$ߛ`, ce qui cassait l'affichage dans l'application. Il en va de même pour `{{nom}}`, `\n`, `<b>` et les liens. `placeholders: false` rend l'ancien comportement.

### Projet

- Le code source écrit de nouveau les lettres N'Ko et les signes combinés en séquences `\uXXXX`, comme le demandent les règles du projet.
- La vérification du paquet compilé (`npm run test:dist`) teste aussi les variables et `untonedWords`.

## 0.2.0 (6 décembre 2026)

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
