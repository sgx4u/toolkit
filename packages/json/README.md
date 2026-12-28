<div align="center">
<h1 align="center">⚙️ @sgx4u/json ⚙️</h1>

<h3 align="center">Repairs and parses JSON from language models and streams, keeps types through it, and queries, patches and hashes it.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/json` is 28 functions for JSON: take it out of a model reply and repair it, read it while it streams, parse and write it without a throw, read a config file that has comments, keep types through it, point into it, query it, patch it, edit it in the text of a file with its comments kept, and give it one canonical form and hash. Every function is a named export of one entry point, so a bundler keeps only the ones you import. The only dependencies are other `@sgx4u` packages.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/json       # pnpm
npm install @sgx4u/json    # npm
yarn add @sgx4u/json       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    applyJsonPatch,
    createJsonStream,
    parseLlmJson,
    repairJson,
} from "@sgx4u/json";

repairJson("{name: 'Ada', tags: ['x',],}");
// '{"name":"Ada","tags":["x"]}'

await parseLlmJson('Here: {"amount": 2}');
// { success: true, value: { amount: 2 }, complete: true }

const stream = createJsonStream();
stream.push('Sure! {"name": "Ad');
stream.read();
// { value: { name: "Ad" }, complete: false }

applyJsonPatch({
    document: { a: 1 },
    patch: [{ op: "add", path: "/b", value: 2 }],
});
// { a: 1, b: 2 }
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated, and bad input does not throw.** Text that cannot be read and a patch that cannot apply give `undefined`, `parseLlmJson` resolves with a reason, and `parseJsonc` and `findJsonError` return where the text is wrong. The exceptions are `parseNdjsonStream` and `parseJsonArrayStream`, which pass on the error of a source that fails and what your `onInvalidLine` or `onInvalidJson` throws, and `parseJson` and `stringifyJson` throw when `isKeepingLargeIntegers` is set in an engine that cannot do it.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time. Use `isValidJsonPatch` for a patch from a model.
- **`__proto__` is dropped.** A `__proto__` key in text, a patch or a path never changes a prototype.
- **Depth.** The tolerant parser, the comparisons, `isJsonValue` and `toJsonValue` stop at 500 levels. A value that contains itself is not JSON: the patch creators and `applyJsonMergePatch` use it whole, and `editJsonText` returns `undefined` for it.
- **Ordinary mistakes only.** The repair covers single and smart quotes, unescaped quotes inside a text, unquoted keys, missing and trailing commas, `//` and block comments, Python literals, missing closers, escaped quotes, backtick values, texts joined with `+` and a `...` after the last item. An escape that JSON does not have, such as `\d`, keeps its backslash, and so does a `\u` without four hex digits. `.5` and `5.` are numbers. A number with a leading zero, such as `02134`, becomes text. A number at the very end of a cut-off object or array is left out. On one line, some missing commas after a text in an array are not added, as the JSDoc of `repairJson` says. It does not guess a missing colon.
- **No part of a broken value.** A value that has clearly started as JSON and cannot be read is skipped as a whole, so an object inside it is never the answer.
- **Large integers.** JSON numbers are JavaScript numbers, so an integer beyond `Number.MAX_SAFE_INTEGER` is rounded. To keep every digit of a 64-bit id, set `isKeepingLargeIntegers`: `parseJson` then reads such an integer as a `bigint`, and `stringifyJson` writes a `bigint` as a number. It needs Node 21, Chrome 114, Firefox 135, Safari 18.4 or later.
- **JSONC.** `parseJsonc`, `editJsonText` and `findJsonPointerPosition` accept comments and trailing commas, and nothing else beyond JSON.
- **Byte order mark.** One at the start of a text or a stream is skipped.
- **JSONPath.** `queryJson` reads RFC 9535 without the functions `match` and `search`.
- **Argument shape.** A function with one value takes it bare; `parseJson` also takes `{ text, isKeepingLargeIntegers }`, and `parseLlmJson` also takes `{ text, validate }`. `stringifyJson`, `hashJson`, `toJsonValue`, `parseNdjsonStream`, `parseJsonArrayStream` and every function with two values take one flat object.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/FUNCTIONS.md) lists all 28 in one table; `pnpm functions` writes it and these lines.

<h3 id="models-and-streams">Models and streams</h3>

Read the JSON a language model or a stream sends.

- [`extractJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/extract-json/extract-json.ts) — Returns the first JSON object or array in model text.
- [`repairJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/repair-json/repair-json.ts) — Returns strict, compact JSON text for what a model wrote.
- [`parseLlmJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-llm-json/parse-llm-json.ts) — Takes the JSON out of a model reply, repairs it, parses it and checks it.
- [`parsePartialJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-partial-json/parse-partial-json.ts) — Parses JSON that may be cut off at any point.
- [`createJsonStream`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/create-json-stream/create-json-stream.ts) — Returns a reader for a JSON object or array that a model streams.
- [`parseNdjsonStream`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-ndjson-stream/parse-ndjson-stream.ts) — Yields the value of each line of a stream of JSON Lines.
- [`parseJsonArrayStream`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-json-array-stream/parse-json-array-stream.ts) — Yields each item of a JSON array as soon as it has arrived in a stream.

<h3 id="read-and-write">Read, write and hash</h3>

Parse, write, check, copy and hash JSON.

- [`parseJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-json/parse-json.ts) — Parses JSON text, and returns `undefined` instead of throwing.
- [`parseJsonc`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-jsonc/parse-jsonc.ts) — Parses JSON with comments and trailing commas (JSONC), such as a `tsconfig.json`, and says where the text is wrong.
- [`findJsonPointerPosition`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/find-json-pointer-position/find-json-pointer-position.ts) — Finds where the value or the key of a JSON Pointer stands in JSON text.
- [`findJsonError`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/find-json-error/find-json-error.ts) — Finds the first place where text is not JSON, with its line and column.
- [`stringifyJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/stringify-json/stringify-json.ts) — Writes a value as JSON text, and returns `undefined` instead of throwing.
- [`toJsonValue`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/to-json-value/to-json-value.ts) — Copies any value into plain JSON data, for a log, a crash report or a tool result.
- [`serializeTypedJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/serialize-typed-json/serialize-typed-json.ts) — Writes a value as JSON text that keeps its types, for `parseTypedJson` to read back.
- [`parseTypedJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-typed-json/parse-typed-json.ts) — Reads back the text that `serializeTypedJson` wrote.
- [`isJsonValue`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/is-json-value/is-json-value.ts) — Reports whether a value is JSON data, so writing and parsing it keeps it.
- [`canonicalizeJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/canonicalize-json/canonicalize-json.ts) — Writes a value as canonical JSON (RFC 8785): sorted keys and no white space.
- [`hashJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/hash-json/hash-json.ts) — Hashes the canonical JSON of a value, for a cache key or a change check.

<h3 id="pointers-and-patches">Pointers, queries and patches</h3>

Point into and query JSON, and describe and apply changes to it.

- [`parseJsonPointer`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/parse-json-pointer/parse-json-pointer.ts) — Splits an RFC 6901 JSON Pointer into its keys and indexes, as strings.
- [`formatJsonPointer`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/format-json-pointer/format-json-pointer.ts) — Joins keys and indexes into an RFC 6901 JSON Pointer.
- [`getJsonPointerValue`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/get-json-pointer-value/get-json-pointer-value.ts) — Returns the value a JSON Pointer names in a document.
- [`queryJson`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/query-json/query-json.ts) — Returns every value a JSONPath query selects in a document, with its pointer.
- [`applyJsonPatch`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/apply-json-patch/apply-json-patch.ts) — Applies an RFC 6902 JSON Patch and returns the edited document.
- [`editJsonText`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/edit-json-text/edit-json-text.ts) — Edits values in the text of a JSON file and leaves the rest of it as it is.
- [`createJsonPatch`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/create-json-patch/create-json-patch.ts) — Returns an RFC 6902 JSON Patch that turns `before` into `after`.
- [`isValidJsonPatch`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/is-valid-json-patch/is-valid-json-patch.ts) — Reports whether a value is a well-formed RFC 6902 JSON Patch, such as one a model wrote.
- [`applyJsonMergePatch`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/apply-json-merge-patch/apply-json-merge-patch.ts) — Applies an RFC 7396 JSON Merge Patch and returns the edited document.
- [`createJsonMergePatch`](https://github.com/sgx4u/toolkit/blob/release/json/v1/packages/json/src/create-json-merge-patch/create-json-merge-patch.ts) — Returns an RFC 7396 JSON Merge Patch that turns `before` into `after`.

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
