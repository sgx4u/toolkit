<div align="center">
<h1 align="center">⚙️ @sgx4u/boolean ⚙️</h1>

<h3 align="center">Reads a boolean from text, writes one as a word, and answers questions about lists of booleans and predicates.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/boolean` is 12 small functions for the boolean work the language leaves to you: reading a boolean from text such as `"yes"`, `"off"` or `"oui"`, writing one as a word, asking a question about a list of booleans, and combining predicates. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/boolean       # pnpm
npm install @sgx4u/boolean    # npm
yarn add @sgx4u/boolean       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    allPass,
    exactlyOne,
    formatBoolean,
    parseBoolean,
} from "@sgx4u/boolean";

parseBoolean(" YES ");
// true

parseBoolean("maybe");
// undefined

parseBoolean({ value: process.env.DEBUG, fallback: false });
// false when DEBUG is not set or is not a word the package knows

parseBoolean({ value: "oui", locale: "fr" });
// true

formatBoolean({ value: true, style: "yes-no", capitalization: "sentence" });
// "Yes"

exactlyOne([false, true, false]);
// true

const isSmallEven = allPass([
    (value: number) => value % 2 === 0,
    (value: number) => value < 10,
]);
[2, 7, 12].filter(isSmallEven);
// [2]
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated, and nothing throws.** No function changes an input or throws an error of its own. A predicate you pass may throw, and that error reaches you.
- **The types are the contract.** A function takes what its types say and returns the plain result. `parseBoolean` is the one function that takes any value, because reading unknown data is its job; it returns `undefined`, or your `fallback`, for a value it does not recognise. Pass data that may be an object as `parseBoolean({ value: data })`, because a bare object is read as the options.
- **Argument shape.** A function that needs one value takes it bare, such as `countTrue([true, false])`. `parseBoolean` and `formatBoolean` take the bare value or one flat object with options, such as `parseBoolean({ value, locale })`.
- **Words.** `parseBoolean` reads `true`, `t`, `yes`, `y`, `on`, `1`, `enable` and `enabled` as `true`, and `false`, `f`, `no`, `n`, `off`, `0`, `disable` and `disabled` as `false`, after trimming spaces and ignoring letter case. The numbers `1` and `0` count too. `truthyWords` and `falsyWords` add your own words, and a word on both sides is `true`.
- **Locales.** A `locale` such as `"fr"` or `"hi-IN"` adds the yes and no words of its language. `listBooleanLocales()` names the languages, and `getBooleanWords(locale)` lists the words. An unknown language adds nothing, and English still works.
- **Lists of booleans.** An empty list gives `0` for `countTrue`, `true` for `areEqual`, and `false` for `exactlyOne` and `isMajorityTrue`.
- **Predicates.** `allPass`, `anyPass`, `nonePass` and `exactlyOnePass` return one predicate. It runs your predicates in order, stops as soon as the answer is known, and reads the list each time it is called. A list of type guards alone, written in the call of `allPass` or `anyPass`, gives a type guard; a generic guard that proves no known type on its own makes the result a plain predicate.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/FUNCTIONS.md) lists all 12 in one table; `pnpm functions` writes it and these lines.

<h3 id="parse-and-format">Parse and format</h3>

Read a boolean from a value, or write one as a word.

- [`parseBoolean`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/parse-boolean/parse-boolean.ts) — Reads a boolean from a boolean, a `1` or `0`, or a yes or no word.
- [`formatBoolean`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/format-boolean/format-boolean.ts) — Writes a boolean as a word such as `"true"`, `"no"` or `"ON"`.
- [`getBooleanWords`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/get-boolean-words/get-boolean-words.ts) — Lists the words `parseBoolean` reads as `true` and as `false`.
- [`listBooleanLocales`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/list-boolean-locales/list-boolean-locales.ts) — Lists the language codes that have yes and no words.

<h3 id="lists-of-booleans">Lists of booleans</h3>

Ask a question about a list of booleans.

- [`countTrue`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/count-true/count-true.ts) — Counts the items of `values` that are `true`.
- [`exactlyOne`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/exactly-one/exactly-one.ts) — Reports whether exactly one item of `values` is `true`.
- [`areEqual`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/are-equal/are-equal.ts) — Reports whether every item of `values` is the same boolean, all `true` or all `false`.
- [`isMajorityTrue`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/is-majority-true/is-majority-true.ts) — Reports whether more items of `values` are `true` than `false`.

<h3 id="predicates">Predicates</h3>

Combine predicates into one.

- [`allPass`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/all-pass/all-pass.ts) — Combines predicates into one that is `true` when every predicate is `true`.
- [`anyPass`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/any-pass/any-pass.ts) — Combines predicates into one that is `true` when at least one predicate is `true`.
- [`nonePass`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/none-pass/none-pass.ts) — Combines predicates into one that is `true` when no predicate is `true`.
- [`exactlyOnePass`](https://github.com/sgx4u/toolkit/blob/release/boolean/v1/packages/boolean/src/exactly-one-pass/exactly-one-pass.ts) — Combines predicates into one that is `true` when exactly one predicate is `true`.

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
