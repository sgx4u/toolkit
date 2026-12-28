<div align="center">
<h1 align="center">⚙️ @sgx4u/language ⚙️</h1>

<h3 align="center">English word forms, numbers in words, syllables, readability and phonetic codes, plus stop words, keywords, profanity and language detection.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/language` is 22 functions that work with the words of a language: English plurals, articles, ordinals, counts, stems and number words, amounts of money in words, syllables and readability scores, codes for how a word sounds, stop words, keywords and key phrases in many languages, a list of offensive English words to find, and a guess of the language of a text. Every function is a named export of one entry point, so a bundler keeps only the ones you import. It depends only on [`@sgx4u/string`](https://github.com/sgx4u/toolkit/tree/production/packages/string#readme), which counts the words and sentences, and on [`@sgx4u/money`](https://github.com/sgx4u/toolkit/tree/production/packages/money#readme), which knows the decimals of each currency.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/language       # pnpm
npm install @sgx4u/language    # npm
yarn add @sgx4u/language       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    detectLanguage,
    extractKeywords,
    formatCount,
    getOrdinal,
    parseNumberWords,
    pluralize,
    soundsAlike,
    spellCurrency,
    spellNumber,
} from "@sgx4u/language";

pluralize("city");
// "cities"

formatCount({ text: "apple", count: 2 });
// "2 apples"

getOrdinal(22);
// "22nd"

spellNumber({ count: 21, ordinal: true });
// "twenty-first"

parseNumberWords("two lakh fifty thousand");
// 250000

spellCurrency({ amount: 1.01, currency: "USD" });
// "one dollar and one cent"

soundsAlike({ first: "Smith", second: "Smyth" });
// true

extractKeywords("cat hat cat");
// [{ keyword: "cat", count: 2 }, { keyword: "hat", count: 1 }]

detectLanguage("Todos los seres humanos nacen libres")?.language;
// "es"
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated, and almost nothing throws.** Only `detectLanguage` throws a `RangeError`, for a language in `languages` that it cannot detect. No function changes its input, and every list or object it returns is a separate one. When there is no answer, a function gives `undefined`, `false` or `[]`, as its JSDoc says.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.
- **English, unless it takes a `locale`.** Plurals, articles, ordinals, number words, stems, syllables, readability and phonetic codes follow English. `removeStopWords`, `extractKeywords` and `extractKeyPhrases` use the stop words of `locale`, the built-in list of `findProfanity` is English, and `formatCount` writes its number for `locale`. In an `X of Y` phrase such as `cup of coffee`, the noun before `of` is inflected, except after `out of`, so `out of stock item` gives `out of stock items`. A camelCase, PascalCase or snake_case name inflects its last word, so `userMovie` gives `userMovies` and `order_box` gives `order_boxes`. A malformed locale such as `"en_US"` is read as English.
- **`detectLanguage` guesses.** Read its `confidence`, and give it a whole sentence when you can. Text that is too short, or that two languages match equally well, gives `undefined`.
- **Large data only where it is used.** `detectLanguage` brings about 350 kB (compressed) of letter statistics, `countSyllables` and `getReadabilityScore` about 30 kB of words, and `removeStopWords`, `extractKeywords` and `extractKeyPhrases` about 8 kB of stop words. A bundler leaves them out unless you import those functions.
- **Third-party data.** The letter statistics of `detectLanguage` are from [Nito-ELD](https://github.com/nitotm/efficient-language-detector), under the Apache License 2.0. The offensive words are from [cuss](https://github.com/words/cuss), under the MIT License, the stop words from the [Snowball](https://snowballstem.org/) site (which derived its Ukrainian list from the Ukrainian Wikipedia) with the French `a` and `est` added, and, for Hindi, from Apache Lucene, under the BSD License, and the syllable counts from the CMU Pronouncing Dictionary, under a BSD-style licence. Each data file holds its notice.
- **Argument shape.** A function whose only required argument is the text or the number takes it bare or as one flat object with options. With two or more required values it takes one flat object.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/FUNCTIONS.md) lists all 22 in one table; `pnpm functions` writes it and these lines.

<h3 id="word-forms">Word forms</h3>

Inflect English nouns and reduce a word to its stem.

- [`pluralize`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/pluralize/pluralize.ts) — Returns the English singular or plural of a noun.
- [`singularize`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/singularize/singularize.ts) — Returns the English singular of a noun.
- [`isPlural`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/is-plural/is-plural.ts) — Reports whether an English noun is plural.
- [`isSingular`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/is-singular/is-singular.ts) — Reports whether an English noun is singular.
- [`getIndefiniteArticle`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/get-indefinite-article/get-indefinite-article.ts) — Returns the English indefinite article for a word.
- [`stemWord`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/stem-word/stem-word.ts) — Returns the English Porter2 (Snowball English) stem of a word.

<h3 id="numbers-in-words">Numbers in words</h3>

Write counts, ordinals, numbers and money in English, and read number words back.

- [`formatCount`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/format-count/format-count.ts) — Formats a count and the matching English noun.
- [`getOrdinal`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/get-ordinal/get-ordinal.ts) — Writes an English ordinal such as `1st`, `2nd`, `3rd` or `11th`.
- [`spellNumber`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/spell-number/spell-number.ts) — Writes a number in English words.
- [`parseNumberWords`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/parse-number-words/parse-number-words.ts) — Reads a number written in English words.
- [`spellCurrency`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/spell-currency/spell-currency.ts) — Writes an amount of money in English words.

<h3 id="syllables-and-readability">Syllables and readability</h3>

Measure how hard English text is to read.

- [`countSyllables`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/count-syllables/count-syllables.ts) — Counts English syllables in a word or in a text.
- [`getReadabilityScore`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/get-readability-score/get-readability-score.ts) — Returns the Flesch reading ease and the Flesch-Kincaid grade of English text.

<h3 id="sound">Sound</h3>

Compare English words by how they sound.

- [`getSoundex`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/get-soundex/get-soundex.ts) — Returns the American Soundex code of an English name.
- [`getMetaphone`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/get-metaphone/get-metaphone.ts) — Returns the original Metaphone code of an English word.
- [`getDoubleMetaphone`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/get-double-metaphone/get-double-metaphone.ts) — Returns the two Double Metaphone codes of an English word or name.
- [`soundsAlike`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/sounds-alike/sounds-alike.ts) — Reports whether two words share a phonetic code.

<h3 id="keywords-and-language">Keywords and language</h3>

Drop stop words, list keywords and key phrases, find offensive words and guess a language.

- [`removeStopWords`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/remove-stop-words/remove-stop-words.ts) — Removes stop words from the text.
- [`extractKeywords`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/extract-keywords/extract-keywords.ts) — Counts keywords in the text, most frequent first.
- [`extractKeyPhrases`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/extract-key-phrases/extract-key-phrases.ts) — Lists the key phrases of the text, best first.
- [`findProfanity`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/find-profanity/find-profanity.ts) — Finds offensive words in the text.
- [`detectLanguage`](https://github.com/sgx4u/toolkit/blob/release/language/v1/packages/language/src/detect-language/detect-language.ts) — Guesses the language of the text.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

The code is under the [MIT license](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh. Some of the data is under the Apache License 2.0 or a BSD license, as [Conventions](#conventions) lists, so `package.json` names all of them.
