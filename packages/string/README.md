<div align="center">
<h1 align="center">⚙️ @sgx4u/string ⚙️</h1>

<h3 align="center">Grapheme-safe text helpers: case, slicing, search, wrapping, slugs and quoting, with hidden characters, emoji, and encodings such as Base64.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/string` is for the text work that `String` and `Intl` leave to you: 169 functions that change, cut, search, compare, clean and encode text. By default they count what a reader sees as one character, so an emoji or an accented letter is not cut in half. There are no dependencies.

- [Text](#text) — case, slicing, search and replace, comparison, wrapping, slugs, quoting, links, SMS parts and text that arrives in pieces.
- [Hidden characters](#hidden-characters) — find, remove and reveal characters a reader cannot see, and spot look-alike names.
- [Emoji](#emoji) — find, name, list and search emoji, set a skin tone, and turn `:smile:` into 😄 and back.
- [Encodings](#encodings) — Base64, URL-safe Base64, Base32, hex and Punycode, and text files of an unknown encoding.

These subjects are in packages of their own:

- Format checks such as `isEmail` and `isUrl`: [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate#readme)
- Closest and fuzzy matches and ranking: [`@sgx4u/search`](https://github.com/sgx4u/toolkit/tree/production/packages/search#readme)
- English word forms and language detection: [`@sgx4u/language`](https://github.com/sgx4u/toolkit/tree/production/packages/language#readme)
- Markdown: [`@sgx4u/markdown`](https://github.com/sgx4u/toolkit/tree/production/packages/markdown#readme), and HTML escaping: [`@sgx4u/html`](https://github.com/sgx4u/toolkit/tree/production/packages/html#readme)
- CSV, `.env` and logfmt: [`@sgx4u/data-format`](https://github.com/sgx4u/toolkit/tree/production/packages/data-format#readme)
- Text diffs, globs and commit messages: [`@sgx4u/code`](https://github.com/sgx4u/toolkit/tree/production/packages/code#readme), and shell arguments: [`@sgx4u/cli`](https://github.com/sgx4u/toolkit/tree/production/packages/cli#readme)
- Masking and secret redaction: [`@sgx4u/security`](https://github.com/sgx4u/toolkit/tree/production/packages/security#readme)
- Numbers in text and Roman numerals: [`@sgx4u/number`](https://github.com/sgx4u/toolkit/tree/production/packages/number#readme)
- HTTP headers: [`@sgx4u/http`](https://github.com/sgx4u/toolkit/tree/production/packages/http#readme)

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/string       # pnpm
npm install @sgx4u/string    # npm
yarn add @sgx4u/string       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). Its types need TypeScript 5.7 or newer.

<br />

<h2 id="text">Text</h2>

137 functions for everyday text work, built on `Intl`.

<h3 id="text-usage">💡 Usage</h3>

```ts
import { capitalize, extractEmails, slugify, truncate } from "@sgx4u/string";

capitalize("hello");
// "Hello"

truncate({ text: "hello world", maximumLength: 8 });
// "hello w…"

slugify("Hello, World!");
// "hello-world"

extractEmails("Write to ada@example.com today");
// ["ada@example.com"]
```

<h3 id="text-conventions">📏 Conventions</h3>

- **Graphemes by default.** A function that counts or cuts text counts what a reader sees as one character. Pass `unit: "codePoint"` or `unit: "codeUnit"` where the function offers `unit`. A search does not match part of a grapheme, except that `\r` or `\n` is found inside `\r\n`, or when you pass one of the smaller units.
- **No locale means locale-independent rules.** Without `locale`, case mapping uses the locale-independent rules, so the same call gives the same result on every machine. A malformed locale such as `"en_US"` is ignored.
- **A count is clamped like `slice`.** `NaN` and a negative count are `0`, and a fraction is cut to a whole number.
- **Streams.** `iterateSentences` takes the chunks alone or in an object, and `iterateLines`, which has no option, takes only the chunks.
- **Where the kind of a value is read.** Apart from the bare form of a call, a function looks at it only in a `query` that may be one text or a list, a `pattern` that may be a string or a `RegExp`, the chunks or object of `iterateSentences`, the bare rows or object of `formatTextTable`, the pairs or record of `replaceMany`, the text or bytes given to an encoder, and a runtime function such as `RegExp.escape`.
- **Long calls are bounded.** The text a function creates from a count, which is the padding of `pad`, `padStart` and `padEnd`, the width padding of `formatSprintf` and the prefixes of `indent`, is at most 1,000,000 code units, and the text you pass is never cut. `getLevenshteinDistance`, `getDamerauLevenshteinDistance`, `getLongestCommonSubsequence`, `getLongestCommonSubstring` and `getSimilarity` give no answer for two texts whose unit lengths multiply past 16,000,000.

```ts
truncate({ text: "hello world", maximumLength: Number.NaN });
// ""

isCamelCase("");
// false

extractEmails("none");
// []

capitalize("hello");
// "Hello"
capitalize({ text: "hello" });
// "Hello"
```

<br />

<h2 id="hidden-characters">Hidden characters</h2>

9 functions that protect a prompt, a user name or a pasted text from characters a reader cannot see or cannot tell apart.

<h3 id="hidden-characters-usage">💡 Usage</h3>

```ts
import {
    areConfusable,
    escapeHiddenCharacters,
    isMixedScript,
    revealHiddenText,
    stripHiddenCharacters,
} from "@sgx4u/string";

stripHiddenCharacters("pay\u200Bpal");
// "paypal"

escapeHiddenCharacters("pay\u200Bpal");
// "pay<U+200B>pal"

revealHiddenText("Hi\u{E0072}\u{E0075}\u{E006E}");
// "run"

areConfusable({ first: "paypal", second: "p\u0430ypal" });
// true

isMixedScript("p\u0430ypal");
// true
```

<h3 id="hidden-characters-conventions">📏 Conventions</h3>

- **Ordinary text stays whole.** Emoji sequences, the flags of England, Scotland and Wales, the joiners that scripts such as Arabic and the Indic ones need, and the direction marks of right-to-left text are not reported.
- **A guard, not a proof.** These functions catch hidden and look-alike characters. They do not tell whether a text is safe, and a model or a page still has to treat it as untrusted.
- **Unicode data.** Scripts and properties come from your runtime. The look-alike table is Unicode 18.0.0, under the [Unicode License v3](https://www.unicode.org/license.txt), whose notice is in the data file.
- **Kinds.** `findHiddenCharacters`, `hasHiddenCharacters`, `stripHiddenCharacters` and `escapeHiddenCharacters` take the bare text, or an object with `text` and the `kinds` to act on.

<br />

<h2 id="emoji">Emoji</h2>

9 functions for text with emoji, an emoji picker, an autocomplete or a reaction bar.

<h3 id="emoji-usage">💡 Usage</h3>

```ts
import {
    extractEmojis,
    getEmojiName,
    hasEmoji,
    listEmojis,
    removeEmojis,
    replaceEmojiShortcodes,
    replaceEmojisWithShortcodes,
    searchEmojis,
    setEmojiSkinTone,
} from "@sgx4u/string";

hasEmoji("done 🎉");
// true

extractEmojis("a😀b🇺🇸");
// ["😀", "🇺🇸"]

removeEmojis("done 🎉");
// "done "

getEmojiName("👍🏻");
// "thumbs up: light skin tone"

replaceEmojiShortcodes("hello :smile:");
// "hello 😄"

replaceEmojisWithShortcodes("hello 😄");
// "hello :smile:"

listEmojis({ group: "Flags" }).length > 250;
// true

listEmojis({ maximumVersion: 15 }).every((item) => item.version <= 15);
// true

searchEmojis({ query: ":smile", limit: 2 }).map((match) => match.emoji);
// ["😄", "😀"]

setEmojiSkinTone({ emoji: "👋", tone: "medium" });
// "👋🏽"
```

<h3 id="emoji-conventions">📏 Conventions</h3>

- **An emoji is one grapheme.** A flag, a skin tone or a family is several code points and one emoji. It is found, removed and named as one.
- **The runtime's Unicode version counts.** `hasEmoji`, `extractEmojis`, `removeEmojis` and `replaceEmojisWithShortcodes` know the emoji of your runtime, which can be behind the list of `listEmojis`. Pass `maximumVersion` to `listEmojis` or `searchEmojis` to leave out emoji your users' devices cannot show.
- **Unknown stays as it is.** A shortcode that is not in the table is left in the text, `setEmojiSkinTone` gives back text that takes no tone, and `getEmojiName` gives `undefined` for text that is not an emoji.
- **A shortcode stands apart from words.** A code with a Latin letter or a digit directly before or after it is left as it is, so `urn:a:b` does not change. A skin-tone code directly after an emoji or its code is read whatever follows it.
- **Each function carries only its data.** The names, shortcodes, keywords, order and skin tones are separate modules, so `hasEmoji` stays small.
- **Emoji data.** Names, keywords, order and skin tones are from Unicode Emoji 18.0 and CLDR 49, under the [Unicode License v3](https://www.unicode.org/license.txt). Shortcodes are from [gemoji](https://github.com/github/gemoji), under the MIT License. Each data file holds its notice.

<br />

<h2 id="encodings">Encodings</h2>

14 functions that write text or bytes in another alphabet and read them back. One of them, `decodeText`, reads a text file whose encoding is not known.

<h3 id="encodings-usage">💡 Usage</h3>

```ts
import {
    decodeBase32ToBytes,
    decodeBase64,
    decodeBase64ToBytes,
    encodeBase64,
    encodeBase64Url,
    decodeText,
    encodeHex,
    toPunycode,
} from "@sgx4u/string";

encodeBase64("héllo");
// "aMOpbGxv"

decodeBase64("aMOpbGxv");
// "héllo"

encodeBase64Url("hi?>");
// "aGk_Pg"

encodeHex("hi");
// "6869"

decodeBase64ToBytes("iVA=");
// Uint8Array [137, 80]

encodeHex(new Uint8Array([0, 255]));
// "00ff"

decodeBase32ToBytes("nbu q");
// Uint8Array [104, 105]

decodeText({ bytes: new Uint8Array([99, 97, 102, 233]) });
// "café"

toPunycode("bücher.example");
// "xn--bcher-kva.example"
```

<h3 id="encodings-conventions">📏 Conventions</h3>

- **Text is UTF-8.** Every character can be encoded, emoji included, where `btoa` throws.
- **Bytes work too.** The encoders take a string, a `Uint8Array` or an `ArrayBuffer`. A decoder whose name ends in `ToBytes` gives a `Uint8Array`, for data that is not text.
- **No answer is `undefined`.** Text with a wrong character or a wrong length gives `undefined`, and so do bytes that are not UTF-8 when you ask for text. `decodeText` reads bytes that are not UTF-8 in another encoding.
- **Encoding is not encryption.** Anyone can read these forms back.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function; each topic above adds its own.

- **Nothing throws**, except that `iterateLines` and `iterateSentences` pass on an error of the chunks they read. A text function returns text. When there is no answer, a function gives `undefined`, `false` or `[]`, as its JSDoc says.
- **Nothing is mutated.** No function changes its input, and every list it returns is a new one.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.
- **Argument shape.** A function with no option takes only the bare text. One whose only required argument is the text, the query of `searchEmojis` or a list of texts takes it bare or in one flat object. With two or more required values it takes one flat object, and so does `decodeText`.
- **Options on each call.** Nothing you pass is stored between calls, and there are no factories.
- **One entry point.** Every function is a named export, and a bundler keeps only the ones you import. Large tables, such as those for transliteration, display width, look-alikes and emoji names, come only with the functions that read them.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/FUNCTIONS.md) lists all 169 in one table; `pnpm functions` writes it and these lines.

<h3 id="text-functions">Text</h3>

<h4 id="text-case">Case</h4>

Change and check letter case.

- [`capitalize`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/capitalize/capitalize.ts) — Upper-cases the first grapheme of the text.
- [`uncapitalize`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/uncapitalize/uncapitalize.ts) — Lower-cases the first grapheme of the text and leaves the rest unchanged.
- [`swapCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/swap-case/swap-case.ts) — Swaps the case of every cased character in the text.
- [`toCamelCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-camel-case/to-camel-case.ts) — Converts the text to camel case (`fooBar`).
- [`toPascalCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-pascal-case/to-pascal-case.ts) — Converts the text to pascal case (`FooBar`).
- [`toSnakeCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-snake-case/to-snake-case.ts) — Converts the text to snake case (`foo_bar`).
- [`toKebabCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-kebab-case/to-kebab-case.ts) — Converts the text to kebab case (`foo-bar`).
- [`toConstantCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-constant-case/to-constant-case.ts) — Converts the text to constant case (`FOO_BAR`).
- [`toDotCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-dot-case/to-dot-case.ts) — Converts the text to dot case (`foo.bar`).
- [`toPathCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-path-case/to-path-case.ts) — Converts the text to path case (`foo/bar`).
- [`toTrainCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-train-case/to-train-case.ts) — Converts the text to train case (`Foo-Bar`), the HTTP header form.
- [`toPascalSnakeCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-pascal-snake-case/to-pascal-snake-case.ts) — Converts the text to pascal snake case (`Foo_Bar`).
- [`toTitleCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-title-case/to-title-case.ts) — Converts the text to title case.
- [`toSentenceCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-sentence-case/to-sentence-case.ts) — Converts the text to sentence case (`Foo bar`).
- [`toCapitalCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-capital-case/to-capital-case.ts) — Converts the text to capital case (`Foo Bar`).
- [`toNoCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-no-case/to-no-case.ts) — Converts the text to space-separated lower case (`foo bar`).
- [`convertCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/convert-case/convert-case.ts) — Converts the text to the named case.
- [`humanize`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/humanize/humanize.ts) — Turns a token into a short sentence-style phrase.
- [`isCamelCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-camel-case/is-camel-case.ts) — Reports whether the text is already camel case.
- [`isPascalCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-pascal-case/is-pascal-case.ts) — Reports whether the text is already pascal case.
- [`isSnakeCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-snake-case/is-snake-case.ts) — Reports whether the text is already snake case.
- [`isKebabCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-kebab-case/is-kebab-case.ts) — Reports whether the text is already kebab case.
- [`isConstantCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-constant-case/is-constant-case.ts) — Reports whether the text is already constant case.
- [`isTrainCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-train-case/is-train-case.ts) — Reports whether the text is already train case.
- [`isCapitalized`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-capitalized/is-capitalized.ts) — Reports whether the first grapheme of the text is an upper-case letter.
- [`isLowerCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-lower-case/is-lower-case.ts) — Reports whether the text is already in lower case and contains a cased letter.
- [`isUpperCase`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-upper-case/is-upper-case.ts) — Reports whether the text is already in upper case and contains a cased letter.

<h4 id="text-slicing-and-length">Slicing and length</h4>

Count, cut and rearrange text by grapheme, code point or code unit.

- [`getStringLength`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-string-length/get-string-length.ts) — Counts the units of `text`.
- [`splitGraphemes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-graphemes/split-graphemes.ts) — Splits `text` into grapheme clusters.
- [`atString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/at-string/at-string.ts) — Returns one unit of `text` at `index`.
- [`sliceString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/slice-string/slice-string.ts) — Returns a slice of `text` in the chosen unit.
- [`take`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/take/take.ts) — Returns the first `count` units of `text`.
- [`takeLast`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/take-last/take-last.ts) — Returns the last `count` units of `text`.
- [`drop`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/drop/drop.ts) — Removes `count` units from the start of `text`.
- [`dropLast`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/drop-last/drop-last.ts) — Removes `count` units from the end of `text`.
- [`insertString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/insert-string/insert-string.ts) — Inserts `insertion` at `index` in the chosen unit.
- [`replaceRange`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/replace-range/replace-range.ts) — Replaces the units from `start` to `end` with `replacement`.
- [`reverseString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/reverse-string/reverse-string.ts) — Reverses `text` in the chosen unit.
- [`getNgrams`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-ngrams/get-ngrams.ts) — Returns overlapping groups of units from `text`.
- [`splitByLength`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-by-length/split-by-length.ts) — Splits `text` into pieces of `length` units.
- [`truncate`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/truncate/truncate.ts) — Shortens `text` to `maximumLength` units and adds an omission.
- [`truncateToBytes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/truncate-to-bytes/truncate-to-bytes.ts) — Shortens `text` so its UTF-8 encoding is at most `maximumBytes`.
- [`truncateToDisplayWidth`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/truncate-to-display-width/truncate-to-display-width.ts) — Shortens `text` so its display width is at most `maximumWidth`.
- [`getExcerpt`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-excerpt/get-excerpt.ts) — Shortens `text` at the end and appends an omission.
- [`countBytes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/count-bytes/count-bytes.ts) — Returns the UTF-8 byte length of `text`.
- [`countSmsSegments`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/count-sms-segments/count-sms-segments.ts) — Counts the SMS parts a text is sent as, the encoding it needs and the room left in the last part.

<h4 id="text-search-and-replace">Search and replace</h4>

Find, test and replace text without splitting a grapheme.

- [`includes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/includes/includes.ts) — Reports whether `text` contains `search`.
- [`includesAll`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/includes-all/includes-all.ts) — Reports whether `text` contains every string in `searches`.
- [`includesAny`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/includes-any/includes-any.ts) — Reports whether `text` contains any string in `searches`.
- [`startsWith`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/starts-with/starts-with.ts) — Reports whether `text` starts with `search` at `position`.
- [`endsWith`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/ends-with/ends-with.ts) — Reports whether `text` ends with `search` at `position`.
- [`indexOfMatch`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/index-of-match/index-of-match.ts) — Returns the unit index of the first `search`, or `-1` when it is missing.
- [`lastIndexOfMatch`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/last-index-of-match/last-index-of-match.ts) — Returns the last unit index of `search`, or `-1` when it is missing.
- [`countOccurrences`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/count-occurrences/count-occurrences.ts) — Counts how many times `search` occurs in `text`.
- [`replaceAllOccurrences`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/replace-all-occurrences/replace-all-occurrences.ts) — Replaces every match of `pattern` with `replacement`.
- [`replaceMany`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/replace-many/replace-many.ts) — Replaces many search texts in one pass over the original.
- [`highlightMatches`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/highlight-matches/highlight-matches.ts) — Wraps literal matches of `query` with `prefix` and `suffix`.
- [`splitByMatches`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-by-matches/split-by-matches.ts) — Splits `text` into the parts that match `query` and the parts that do not.
- [`splitByRanges`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-by-ranges/split-by-ranges.ts) — Splits `text` at the given positions into parts, each with the ranges that cover it.
- [`getMatchExcerpt`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-match-excerpt/get-match-excerpt.ts) — Cuts out the part of a text that holds the most matches of a search, such as the lines under a search result.
- [`getSubstringBefore`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-substring-before/get-substring-before.ts) — Returns the text before the first `separator`.
- [`getSubstringBeforeLast`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-substring-before-last/get-substring-before-last.ts) — Returns the text before the last `separator`.
- [`getSubstringAfter`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-substring-after/get-substring-after.ts) — Returns the text after the first `separator`.
- [`getSubstringAfterLast`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-substring-after-last/get-substring-after-last.ts) — Returns the text after the last `separator`.
- [`getSubstringBetween`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-substring-between/get-substring-between.ts) — Returns the text between the first `start` and the next `end`.
- [`splitOnce`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-once/split-once.ts) — Splits `text` on the first or last `separator`.
- [`ensurePrefix`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/ensure-prefix/ensure-prefix.ts) — Returns `text` with `prefix` applied once.
- [`ensureSuffix`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/ensure-suffix/ensure-suffix.ts) — Returns `text` with `suffix` applied once.
- [`removePrefix`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/remove-prefix/remove-prefix.ts) — Removes `prefix` from the start of `text` when it is present.
- [`removeSuffix`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/remove-suffix/remove-suffix.ts) — Removes `suffix` from the end of `text` when it is present.

<h4 id="text-comparison">Comparison</h4>

Measure how close two texts are.

- [`getLevenshteinDistance`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-levenshtein-distance/get-levenshtein-distance.ts) — Returns the Levenshtein distance between two texts.
- [`getDamerauLevenshteinDistance`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-damerau-levenshtein-distance/get-damerau-levenshtein-distance.ts) — Returns the Damerau-Levenshtein distance between two texts.
- [`getHammingDistance`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-hamming-distance/get-hamming-distance.ts) — Returns the Hamming distance between two texts of equal length.
- [`getSimilarity`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-similarity/get-similarity.ts) — Returns a similarity score from 0 to 1.
- [`hashString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/hash-string/hash-string.ts) — Returns a fast non-cryptographic hash of the UTF-16 code units of `text`.
- [`getLongestCommonPrefix`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-longest-common-prefix/get-longest-common-prefix.ts) — Returns the longest shared grapheme prefix of `texts`.
- [`getLongestCommonSuffix`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-longest-common-suffix/get-longest-common-suffix.ts) — Returns the longest shared grapheme suffix of `texts`.
- [`getLongestCommonSubstring`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-longest-common-substring/get-longest-common-substring.ts) — Returns the longest contiguous shared substring.
- [`getLongestCommonSubsequence`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-longest-common-subsequence/get-longest-common-subsequence.ts) — Returns the longest common subsequence of two texts.
- [`isEqualText`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-equal-text/is-equal-text.ts) — Reports whether two texts are equal after Unicode normalization.

<h4 id="text-whitespace-lines-and-wrapping">Whitespace, lines and wrapping</h4>

Trim, pad, indent and wrap text, and read it line by line.

- [`trim`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/trim/trim.ts) — Trims graphemes from both ends of `text`.
- [`trimStart`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/trim-start/trim-start.ts) — Trims graphemes from the start of `text`.
- [`trimEnd`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/trim-end/trim-end.ts) — Trims graphemes from the end of `text`.
- [`collapseWhitespace`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/collapse-whitespace/collapse-whitespace.ts) — Collapses each whitespace run to one ASCII space and trims the ends.
- [`normalizePunctuation`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/normalize-punctuation/normalize-punctuation.ts) — Turns typographic punctuation into plain ASCII punctuation.
- [`applySmartQuotes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/apply-smart-quotes/apply-smart-quotes.ts) — Turns ASCII quotes, dashes and dots into typographic punctuation, as SmartyPants does.
- [`isBlank`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-blank/is-blank.ts) — Reports whether text is empty or contains only Unicode whitespace.
- [`pad`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/pad/pad.ts) — Pads `text` out to `maximumLength` units.
- [`padStart`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/pad-start/pad-start.ts) — Pads `text` on the left until it reaches `maximumLength` units.
- [`padEnd`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/pad-end/pad-end.ts) — Pads `text` on the right until it reaches `maximumLength` units.
- [`indent`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/indent/indent.ts) — Prefixes every non-empty line with `character` repeated `count` times.
- [`dedent`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/dedent/dedent.ts) — Removes the common leading indent and one leading and trailing newline.
- [`stripIndent`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/strip-indent/strip-indent.ts) — Removes the common indent and keeps a first line that has no indent.
- [`wrapText`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/wrap-text/wrap-text.ts) — Wraps text onto lines of at most `maximumWidth` display columns.
- [`unwrapText`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/unwrap-text/unwrap-text.ts) — Joins wrapped lines back into paragraphs.
- [`splitLines`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-lines/split-lines.ts) — Splits text on `\n`, `\r\n` and `\r`.
- [`iterateLines`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/iterate-lines/iterate-lines.ts) — Gives the lines of text that arrives in chunks, one at a time.
- [`normalizeLineEndings`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/normalize-line-endings/normalize-line-endings.ts) — Rewrites every line ending to one chosen sequence.
- [`countLines`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/count-lines/count-lines.ts) — Counts lines with the same split as `splitLines`.
- [`getTextPosition`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-text-position/get-text-position.ts) — Finds the line and the column of an index, both counted from 1, as an editor and an error message show them.
- [`stripBom`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/strip-bom/strip-bom.ts) — Removes one leading U+FEFF byte order mark.

<h4 id="text-words-and-sentences">Words and sentences</h4>

Split and count prose, also while it arrives, and shorten a name to its initials.

- [`splitWords`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-words/split-words.ts) — Splits the text into words for case conversion.
- [`countWords`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/count-words/count-words.ts) — Counts the words of prose with `Intl.Segmenter`.
- [`splitSentences`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-sentences/split-sentences.ts) — Splits text into sentences with `Intl.Segmenter` and trims each one.
- [`iterateSentences`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/iterate-sentences/iterate-sentences.ts) — Gives whole sentences as text arrives in chunks, such as the answer of a model that is read aloud or shown as captions.
- [`countSentences`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/count-sentences/count-sentences.ts) — Counts sentences with the same split as `splitSentences`.
- [`getReadingTime`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-reading-time/get-reading-time.ts) — Estimates how long text takes to read.
- [`getInitials`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-initials/get-initials.ts) — Returns the initials of a name: the upper-cased first grapheme of each of the first `maximumLength` words.

<h4 id="text-terminal">Terminal text</h4>

Measure text in columns, line it up, and read colored output.

- [`getDisplayWidth`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-display-width/get-display-width.ts) — Returns the monospaced columns `text` occupies.
- [`hasFullWidthCharacter`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/has-full-width-character/has-full-width-character.ts) — Reports whether `text` contains a wide or fullwidth character.
- [`hasHalfWidthCharacter`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/has-half-width-character/has-half-width-character.ts) — Reports whether `text` contains a halfwidth character.
- [`formatTextTable`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/format-text-table/format-text-table.ts) — Lines up rows as a text table for a terminal.
- [`stripAnsi`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/strip-ansi/strip-ansi.ts) — Removes ANSI escape sequences from text.
- [`splitByAnsiStyles`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-by-ansi-styles/split-by-ansi-styles.ts) — Splits terminal output into runs of plain text, each with the style in force over it.

<h4 id="text-escaping-and-slugs">Escaping, quoting and slugs</h4>

Escape and quote text for code, and turn it into a slug or a file name.

- [`escapeJavaScriptString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/escape-javascript-string/escape-javascript-string.ts) — Escapes text so it can sit inside a JavaScript string literal.
- [`escapeRegExp`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/escape-reg-exp/escape-reg-exp.ts) — Escapes text so it can be pasted into a regular expression as a literal.
- [`escapeSqlLike`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/escape-sql-like/escape-sql-like.ts) — Escapes text so it can sit inside a SQL `LIKE` pattern.
- [`quoteString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/quote-string/quote-string.ts) — Wraps text in quotes and escapes that quote and backslashes inside it.
- [`unquoteString`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/unquote-string/unquote-string.ts) — Removes one matching surrounding quote pair and unescapes it.
- [`slugify`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/slugify/slugify.ts) — Builds a slug from letters and digits.
- [`slugifyTransliterated`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/slugify-transliterated/slugify-transliterated.ts) — Builds a slug from the transliteration of text.
- [`transliterate`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/transliterate/transliterate.ts) — Maps text to Latin letters.
- [`removeDiacritics`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/remove-diacritics/remove-diacritics.ts) — Removes the diacritics of Latin letters and maps a few of them to ASCII.
- [`toFilename`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-filename/to-filename.ts) — Turns text into one safe file name.
- [`getUniqueName`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-unique-name/get-unique-name.ts) — Returns `name`, or the same stem with the next free number.

<h4 id="text-extraction-and-formatting">Extraction and formatting</h4>

Find email addresses, URLs, hashtags and mentions, or split text around them, and format identifiers and templates. All of them agree on what an address is, and none is read inside a URL.

- [`extractEmails`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/extract-emails/extract-emails.ts) — Finds email addresses in the text.
- [`extractUrls`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/extract-urls/extract-urls.ts) — Finds URLs in the text.
- [`extractHashtags`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/extract-hashtags/extract-hashtags.ts) — Finds hashtags in the text.
- [`extractMentions`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/extract-mentions/extract-mentions.ts) — Finds `@` mentions in the text.
- [`splitByLinks`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/split-by-links/split-by-links.ts) — Splits text into plain text and the addresses in it, ready to draw as links.
- [`formatCreditCardNumber`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/format-credit-card-number/format-credit-card-number.ts) — Groups the digits in the text as the card prints them.
- [`formatIban`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/format-iban/format-iban.ts) — Groups the letters and digits in the text into fours.
- [`formatWithPattern`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/format-with-pattern/format-with-pattern.ts) — Puts text into a shape such as `###-##-####`, also while it is typed.
- [`formatSprintf`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/format-sprintf/format-sprintf.ts) — Formats a template with `printf` specifiers.
- [`getFormattedCaret`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-formatted-caret/get-formatted-caret.ts) — Gives the caret position in a formatted text that matches the caret in the text as typed, so an input that formats while a person types does not send the caret to the end.
- [`interpolate`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/interpolate/interpolate.ts) — Replaces `{name}` or `{{name}}` placeholders with string values.

<h4 id="text-direction">Direction</h4>

Tell whether text reads left to right or right to left.

- [`getTextDirection`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-text-direction/get-text-direction.ts) — Returns `"ltr"`, `"rtl"` or `undefined` when the text has no strong character.

<h3 id="hidden-characters-functions">Hidden characters</h3>

<h4 id="hidden-characters-find">Find and remove</h4>

See what a text hides, and take it out.

- [`findHiddenCharacters`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/find-hidden-characters/find-hidden-characters.ts) — Lists the hidden characters of a text: the ones a reader cannot see.
- [`hasHiddenCharacters`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/has-hidden-characters/has-hidden-characters.ts) — Tells whether a text holds a hidden character.
- [`stripHiddenCharacters`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/strip-hidden-characters/strip-hidden-characters.ts) — Removes the hidden characters from a text.
- [`escapeHiddenCharacters`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/escape-hidden-characters/escape-hidden-characters.ts) — Writes each hidden character as `<U+200B>`, so a person can see it.
- [`revealHiddenText`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/reveal-hidden-text/reveal-hidden-text.ts) — Reads the text smuggled into a text as invisible tag characters or variation selectors.

<h4 id="hidden-characters-look-alikes">Look-alikes and scripts</h4>

Spot a name that imitates another one.

- [`toConfusableSkeleton`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-confusable-skeleton/to-confusable-skeleton.ts) — Returns the UTS #39 skeleton of a text, the form to compare look-alikes by.
- [`areConfusable`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/are-confusable/are-confusable.ts) — Tells whether two texts look alike, such as a name and its spoof.
- [`getScripts`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-scripts/get-scripts.ts) — Lists the Unicode scripts a text is written in, such as `Latin` or `Greek`.
- [`isMixedScript`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/is-mixed-script/is-mixed-script.ts) — Tells whether a text mixes scripts in a way that ordinary writing does not.

<h3 id="emoji-functions">Emoji</h3>

<h4 id="emoji-find">Find and remove</h4>

Look for emoji in a text, or take them out.

- [`hasEmoji`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/has-emoji/has-emoji.ts) — Reports whether the text contains an emoji grapheme.
- [`extractEmojis`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/extract-emojis/extract-emojis.ts) — Lists the emoji graphemes of the text.
- [`removeEmojis`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/remove-emojis/remove-emojis.ts) — Removes emoji graphemes from the text.

<h4 id="emoji-names">Names and shortcodes</h4>

Turn an emoji into a name or a shortcode, and a shortcode into an emoji.

- [`getEmojiName`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/get-emoji-name/get-emoji-name.ts) — Returns the English CLDR short name of an emoji.
- [`replaceEmojiShortcodes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/replace-emoji-shortcodes/replace-emoji-shortcodes.ts) — Replaces `:shortcode:` aliases with the matching emoji.
- [`replaceEmojisWithShortcodes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/replace-emojis-with-shortcodes/replace-emojis-with-shortcodes.ts) — Writes the emoji of a text as `:shortcode:` aliases.

<h4 id="emoji-pickers">Pickers and reactions</h4>

Build an emoji picker, an autocomplete or a reaction bar.

- [`listEmojis`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/list-emojis/list-emojis.ts) — Lists every emoji in the order of an emoji picker.
- [`searchEmojis`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/search-emojis/search-emojis.ts) — Finds the emoji that match what a user types, best first.
- [`setEmojiSkinTone`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/set-emoji-skin-tone/set-emoji-skin-tone.ts) — Gives an emoji a skin tone, changes it or takes it off.

<h3 id="encodings-functions">Encodings</h3>

<h4 id="encodings-base64">Base64</h4>

Write and read Base64 and its URL-safe form.

- [`encodeBase64`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/encode-base64/encode-base64.ts) — Encodes text or bytes as standard Base64.
- [`decodeBase64`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-base64/decode-base64.ts) — Decodes standard Base64 to text.
- [`decodeBase64ToBytes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-base64-to-bytes/decode-base64-to-bytes.ts) — Decodes standard Base64 to bytes, such as a file or a key.
- [`encodeBase64Url`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/encode-base64-url/encode-base64-url.ts) — Encodes text or bytes as URL-safe Base64 without padding.
- [`decodeBase64Url`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-base64-url/decode-base64-url.ts) — Decodes URL-safe Base64 to text.
- [`decodeBase64UrlToBytes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-base64-url-to-bytes/decode-base64-url-to-bytes.ts) — Decodes URL-safe Base64 to bytes, such as a key or a signature.

<h4 id="encodings-base32">Base32</h4>

Write and read Base32, the form of authenticator app secrets.

- [`encodeBase32`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/encode-base32/encode-base32.ts) — Encodes text or bytes as Base32, the form of authenticator app secrets.
- [`decodeBase32ToBytes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-base32-to-bytes/decode-base32-to-bytes.ts) — Decodes Base32 to bytes, such as an authenticator app secret.

<h4 id="encodings-hex">Hex</h4>

Write and read hexadecimal text.

- [`encodeHex`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/encode-hex/encode-hex.ts) — Encodes text or bytes as lowercase hexadecimal.
- [`decodeHex`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-hex/decode-hex.ts) — Decodes hexadecimal text to text.
- [`decodeHexToBytes`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-hex-to-bytes/decode-hex-to-bytes.ts) — Decodes hexadecimal text to bytes, such as a hash or a signature.

<h4 id="encodings-text-files">Text files</h4>

Read a file whose encoding is not known.

- [`decodeText`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/decode-text/decode-text.ts) — Decodes the bytes of a text file whose encoding is not known, such as a CSV file from a spreadsheet.

<h4 id="encodings-punycode">Punycode</h4>

Write and read international domain names.

- [`toPunycode`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/to-punycode/to-punycode.ts) — Converts a domain or label to ASCII punycode.
- [`fromPunycode`](https://github.com/sgx4u/toolkit/blob/release/string/v1/packages/string/src/from-punycode/from-punycode.ts) — Converts a punycode domain or label to Unicode.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
