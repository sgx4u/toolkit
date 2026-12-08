<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/unicode-guard 🌟</h1>

<h3 align="center">Finds, reveals, and strips hidden Unicode characters, and detects confusable and mixed-script text.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/unicode-guard` finds characters that hide text from people: Unicode tag smuggling, bidi overrides used by Trojan Source, default-ignorables, controls, private-use characters, and noncharacters. It can strip them, report them, or replace them with a visible `<U+XXXX>` marker. It also detects look-alike characters and mixed-script text.

The default strip does not break emoji or ordinary right-to-left text. ZWJ inside an emoji ZWJ sequence stays. The flag emoji for England, Scotland, and Wales stay, because they are built from tag characters. ZWJ and ZWNJ that Arabic, Persian, and Indic words need stay. LRM, RLM, and ALM stay only when the text already contains a right-to-left letter.

Confusable skeletons and script checks live on `@sgx4u/unicode-guard/confusables`, and exact Ideographic Variation Database checks live on `@sgx4u/unicode-guard/ideographic-variation`, so a caller who only strips hidden characters downloads neither table.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md). Unicode data is under the Unicode License v3. See [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/unicode-guard       # pnpm
npm install @sgx4u/unicode-guard    # npm
yarn add @sgx4u/unicode-guard       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). It has no runtime dependencies. Script, letter, mark, and emoji classes come from the engine's own Unicode property escapes. On an engine older than Unicode 17.0, such as Node 22.12 with Unicode 16, characters from scripts added since are unassigned to the engine and have no script. The generated tables (confusables, joining types, emoji sequences, ideographic variation) are Unicode 17.0.0 on every engine.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { guardText, revealHiddenText } from "@sgx4u/unicode-guard";
import { areConfusable } from "@sgx4u/unicode-guard/confusables";

guardText("a\u200Bb").text; // "ab"
guardText("a\u200Bb", { mode: "detect" }).removed;
// [{ codePoint: 0x200b, index: 1, reason: "zero-width" }]

revealHiddenText("\u{E0068}\u{E0069}"); // "hi"

areConfusable({ first: "a", second: "\u0430" }); // true
```

<br />

<h2 id="hidden-characters">🫥 Hidden characters</h2>

`mode` is `"strip"` by default. `"detect"` returns the input unchanged and reports what a strip would remove. `"escape"` replaces each removed character with `<U+200B>` style text, using at least four uppercase hexadecimal digits. `index` is the UTF-16 index in the input. `normalize` (`"NFC"`, `"NFKC"`, or `false`) runs after strip or escape. It does not run in detect mode, so detect never changes the text.

Removed by default:

| Characters                                                                                                                                                                              | Reason               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Tag characters U+E0000..U+E007F outside an RGI flag tag sequence                                                                                                                        | `tag`                |
| Bidi embedding, override, and isolate controls U+202A..U+202E and U+2066..U+2069                                                                                                        | `bidi-control`       |
| LRM, RLM, and ALM when the text has no right-to-left letter                                                                                                                             | `directional-mark`   |
| U+200B, and U+200C or U+200D outside the contexts below                                                                                                                                 | `zero-width`         |
| Variation selectors outside a valid emoji presentation sequence, and VS17..VS256 that do not follow an ideograph                                                                        | `variation-selector` |
| C0 and C1 controls, and DELETE, except tab, line feed, and carriage return                                                                                                              | `control`            |
| Private-use characters                                                                                                                                                                  | `private-use`        |
| Noncharacters                                                                                                                                                                           | `noncharacter`       |
| Every other `Default_Ignorable_Code_Point`, such as U+00AD SOFT HYPHEN, U+034F, U+2060..U+206F, the Hangul fillers, and U+E0080..U+E0FFF, and U+FEFF when it is not the first character | `default-ignorable`  |

Kept by default:

- Emoji ZWJ sequences (`element (U+200D element)+`, UTS #51), emoji keycaps, and emoji presentation sequences listed in the Unicode emoji variation sequences. The element is an emoji character, an emoji presentation sequence, an emoji modifier sequence, a regional-indicator flag, a keycap, or an RGI flag tag sequence.
- The RGI flag tag sequences only: England, Scotland, and Wales. A well-formed tag sequence with any other base is the smuggling wrapper (an emoji, hidden tags, and U+E007F), so those tag characters are stripped and `revealHiddenText` decodes them.
- ZWNJ in UTS #39 §3.1.1 rule A1 (`$LJ $T* ZWNJ $RJ`) and rule A2 (`$L $M* $V $M1* ZWNJ $M1* $L`), and ZWJ in rule B (`$L $M* $V $M1* ZWJ` not followed by a dependent vowel). The matched characters must share one script. The identifier-profile rule that the same span must already be in NFC is not applied: this function scans arbitrary text, and requiring NFC would drop a joiner from text that is only unnormalized. Joining types come from Unicode 17.0.0 `ArabicShaping.txt`, with the standard default that unlisted marks and format characters are transparent. `Joining_Type` is not a JavaScript property escape.
- LRM (U+200E), RLM (U+200F), and ALM (U+061C) when the text contains a right-to-left letter. Format characters such as ALM and the Arabic number signs carry an Arabic script value but are not letters, so they do not count.
- A leading U+FEFF.
- VS17..VS256 (U+E0100..U+E01EF) right after an ideograph (`\p{Ideographic}`). The root entry does not check whether the pair is registered, because the Ideographic Variation Database would add about 17 kB brotli to every import. Use [`stripUnregisteredIdeographicVariations`](#ideographic-variation) for the exact rule.

`KeepPolicy` turns those exceptions off, or turns bidi controls on:

| Field                               | Default | Effect when `true`                            |
| ----------------------------------- | ------- | --------------------------------------------- |
| `emojiSequences`                    | `true`  | Keep the emoji sequences above.               |
| `joinersInScripts`                  | `true`  | Keep ZWJ and ZWNJ in rules A1, A2, and B.     |
| `directionalMarksInRightToLeftText` | `true`  | Keep LRM, RLM, and ALM in right-to-left text. |
| `bidiControls`                      | `false` | Keep the bidi controls.                       |

<br />

<h2 id="confusables">🔎 Confusables</h2>

```ts
import {
    areConfusable,
    getScripts,
    isMixedScript,
    toConfusableSkeleton,
} from "@sgx4u/unicode-guard/confusables";
```

`toConfusableSkeleton` is NFD, then removal of every default-ignorable character, then the Unicode 17.0.0 confusable prototype for each character, then NFD again, as UTS #39 defines it. So `paypal` and `pay\u200Bpal` have the same skeleton. It is not the bidi skeleton. `areConfusable` is true when the skeletons are equal and the strings differ.

`getScripts` returns the resolved script set from `Script_Extensions`, ignoring characters whose extensions are only Common or Inherited. Names are the Unicode Script long names, sorted. `isMixedScript` is false for a single script and for the UTS #39 highly restrictive sets: Latin with Han, Hiragana, and Katakana; Latin with Han and Bopomofo; Latin with Han and Hangul. Whole-script confusable detection is not in this version.

<br />

<h2 id="ideographic-variation">🈷️ Ideographic variation</h2>

```ts
import {
    isRegisteredIdeographicVariation,
    stripUnregisteredIdeographicVariations,
} from "@sgx4u/unicode-guard/ideographic-variation";

stripUnregisteredIdeographicVariations("\u4E00\u{E0120}\u3402\u{E0100}");
// "\u4E00\u3402\u{E0100}"
```

The root guard keeps VS17..VS256 after any ideograph. This subpath checks each pair against the Ideographic Variation Database of 2026-08-03 and removes the selectors that are not registered for the character before them. It carries that database, about 17 kB brotli, so import it only when the exact rule matters.

<br />

<h2 id="functions">📘 Functions</h2>

### Hidden characters

- [`guardText`](./src/guard-text/guard-text.md) reports hidden characters and strips, detects, or escapes them.
- [`findHiddenCharacters`](./src/find-hidden-characters/find-hidden-characters.md) lists hidden characters without changing the text.
- [`stripHiddenCharacters`](./src/strip-hidden-characters/strip-hidden-characters.md) returns `text` with hidden characters removed.
- [`hasHiddenCharacters`](./src/has-hidden-characters/has-hidden-characters.md) reports whether `text` contains a hidden character.
- [`revealHiddenText`](./src/reveal-hidden-text/reveal-hidden-text.md) decodes ASCII hidden in tag characters outside an RGI emoji tag sequence.

### Factory

- [`createUnicodeGuard`](./src/create-unicode-guard/create-unicode-guard.md) returns the guard functions with `options` bound as the defaults.

### Confusables

- [`toConfusableSkeleton`](./src/confusables/to-confusable-skeleton/to-confusable-skeleton.md) returns the UTS #39 confusable skeleton of `text`.
- [`areConfusable`](./src/confusables/are-confusable/are-confusable.md) reports whether two different strings have the same confusable skeleton.
- [`getScripts`](./src/confusables/get-scripts/get-scripts.md) returns the resolved script set of `text`, ignoring Common and Inherited.
- [`isMixedScript`](./src/confusables/is-mixed-script/is-mixed-script.md) reports whether `text` mixes scripts beyond the UTS #39 highly restrictive sets.

### Ideographic variation

- [`isRegisteredIdeographicVariation`](./src/ideographic-variation/is-registered-ideographic-variation/is-registered-ideographic-variation.md) reports whether `sequence` is one registered ideographic variation sequence.
- [`stripUnregisteredIdeographicVariations`](./src/ideographic-variation/strip-unregistered-ideographic-variations/strip-unregistered-ideographic-variations.md) returns `text` without ideographic variation selectors that do not form a registered sequence with the character before them.

<br />

<h2 id="errors">🚧 Errors</h2>

A string never throws, including a lone surrogate. A value that is not a string, or an option of the wrong type, throws `TypeError`. The message names the argument and the received value.

| Function                                                                                                       | Error       | Why                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every root function, the confusable functions that take a string, and `stripUnregisteredIdeographicVariations` | `TypeError` | `text` is not a string.                                                                                                                                                       |
| `isRegisteredIdeographicVariation`                                                                             | `TypeError` | `sequence` is not a string.                                                                                                                                                   |
| `guardText`, `findHiddenCharacters`, `stripHiddenCharacters`, `hasHiddenCharacters`, `createUnicodeGuard`      | `TypeError` | `options` or `keep` is not an object, `mode` is not `"strip"`, `"detect"`, or `"escape"`, `normalize` is not `"NFC"`, `"NFKC"`, or `false`, or a keep field is not a boolean. |
| `areConfusable`                                                                                                | `TypeError` | The argument is not an object, or `first` or `second` is not a string.                                                                                                        |

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, and Node. It uses Unicode property escapes, `String.prototype.normalize`, and `atob`. It does not use Node built-ins. The confusable table and the ideographic variation table are parsed on first use, and only their subpaths import them.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Regenerate the Unicode tables with `node packages/unicode-guard/scripts/generate-unicode-data.mjs` and commit the result. The package build does not download them.

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh

Unicode data in this package is under the [Unicode License v3](./THIRD-PARTY-NOTICES.md).
