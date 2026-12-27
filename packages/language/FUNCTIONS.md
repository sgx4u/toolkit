# Function reference

Every function `@sgx4u/language` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                         | What it does                                                                  |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [`countSyllables`](./src/count-syllables/count-syllables.ts)                     | Counts English syllables in a word or in a text.                              |
| [`detectLanguage`](./src/detect-language/detect-language.ts)                     | Guesses the language of the text.                                             |
| [`extractKeyPhrases`](./src/extract-key-phrases/extract-key-phrases.ts)          | Lists the key phrases of the text, best first.                                |
| [`extractKeywords`](./src/extract-keywords/extract-keywords.ts)                  | Counts keywords in the text, most frequent first.                             |
| [`findProfanity`](./src/find-profanity/find-profanity.ts)                        | Finds offensive words in the text.                                            |
| [`formatCount`](./src/format-count/format-count.ts)                              | Formats a count and the matching English noun.                                |
| [`getDoubleMetaphone`](./src/get-double-metaphone/get-double-metaphone.ts)       | Returns the two Double Metaphone codes of an English word or name.            |
| [`getIndefiniteArticle`](./src/get-indefinite-article/get-indefinite-article.ts) | Returns the English indefinite article for a word.                            |
| [`getMetaphone`](./src/get-metaphone/get-metaphone.ts)                           | Returns the original Metaphone code of an English word.                       |
| [`getOrdinal`](./src/get-ordinal/get-ordinal.ts)                                 | Writes an English ordinal such as `1st`, `2nd`, `3rd` or `11th`.              |
| [`getReadabilityScore`](./src/get-readability-score/get-readability-score.ts)    | Returns the Flesch reading ease and the Flesch-Kincaid grade of English text. |
| [`getSoundex`](./src/get-soundex/get-soundex.ts)                                 | Returns the American Soundex code of an English name.                         |
| [`isPlural`](./src/is-plural/is-plural.ts)                                       | Reports whether an English noun is plural.                                    |
| [`isSingular`](./src/is-singular/is-singular.ts)                                 | Reports whether an English noun is singular.                                  |
| [`parseNumberWords`](./src/parse-number-words/parse-number-words.ts)             | Reads a number written in English words.                                      |
| [`pluralize`](./src/pluralize/pluralize.ts)                                      | Returns the English singular or plural of a noun.                             |
| [`removeStopWords`](./src/remove-stop-words/remove-stop-words.ts)                | Removes stop words from the text.                                             |
| [`singularize`](./src/singularize/singularize.ts)                                | Returns the English singular of a noun.                                       |
| [`soundsAlike`](./src/sounds-alike/sounds-alike.ts)                              | Reports whether two words share a phonetic code.                              |
| [`spellCurrency`](./src/spell-currency/spell-currency.ts)                        | Writes an amount of money in English words.                                   |
| [`spellNumber`](./src/spell-number/spell-number.ts)                              | Writes a number in English words.                                             |
| [`stemWord`](./src/stem-word/stem-word.ts)                                       | Returns the English Porter2 (Snowball English) stem of a word.                |
