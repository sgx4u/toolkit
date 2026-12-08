<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/llm-json 🌟</h1>

<h3 align="center">Pulls JSON out of LLM output, repairs it, parses truncated JSON, and validates it.</h3>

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

`@sgx4u/llm-json` pulls a JSON object or array out of model text, repairs the usual model mistakes, parses a value that was cut off mid-stream, and checks the result against any [Standard Schema](https://standardschema.dev/). Invalid model output returns `undefined` or a partial value. It does not throw.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/llm-json       # pnpm
npm install @sgx4u/llm-json    # npm
yarn add @sgx4u/llm-json       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). It has no runtime dependencies.

<br />

<h2 id="usage">💡 Usage</h2>

````ts
import { createLlmJson, parseLlmJson, repairJson } from "@sgx4u/llm-json";

repairJson("{a: 1,}");
// '{"a":1}'

await parseLlmJson({ text: '```json\n{"amount": 2}\n```' });
// { value: { amount: 2 }, complete: true, issues: [] }

const parser = createLlmJson({ partial: true });
await parser.parseLlmJson({ text: '{"amount": 12' });
// { value: {}, complete: false, issues: [] }
````

Streaming lives on a separate entry so a one-shot import does not include it:

```ts
import { createJsonStream, parseNdjsonStream } from "@sgx4u/llm-json/stream";

for await (const update of createJsonStream().read(byteStream)) {
    update.value;
}

for await (const item of parseNdjsonStream({ source: lineStream })) {
    item.line;
    item.value;
}
```

<br />

<h2 id="partial-values">🔎 Partial values</h2>

`parsePartialJson` accepts strict JSON and may stop in the middle. A partial string is kept. A partial literal (`tru`) and a key with no value are dropped. A number that touches the end of the text is pending: `"drop"` (the default) leaves it out, and `"keep"` includes it only when it is already a complete JSON number. `-`, `1.`, and `1e` are never completed.

| Input      | `"drop"` | `"keep"`    |
| ---------- | -------- | ----------- |
| `{"a": 12` | `{}`     | `{ a: 12 }` |
| `{"a": 1.` | `{}`     | `{}`        |
| `{"a": -`  | `{}`     | `{}`        |
| `{"a": 1e` | `{}`     | `{}`        |
| `[1, 2, 3` | `[1, 2]` | `[1, 2, 3]` |

`complete` is true only when the text was one whole JSON value. Otherwise `truncatedAt` is a JSON Pointer to the place the text ended. Malformed text, such as `{"a" 1}` or `[1,,2]`, returns `undefined`. Pass that text through `repairJson` first when repair is wanted.

`repairJson` also strips a code fence and the surrounding prose, trailing commas, missing commas, single quotes, unquoted keys, `//` and `/* */` comments, and the literals `True`, `False`, `None`, `undefined`, `NaN`, and `Infinity`. A string that ends in a lone backslash is closed. A bare word is read only as a key: `[todo]` is prose, not `["todo"]`, so `extractJson` skips it and `repairJson("[hello]")` returns `undefined`.

<br />

<h2 id="keys">🔑 Keys</h2>

`__proto__`, `constructor`, and `prototype` are kept as own data properties, the same way `JSON.parse` keeps them. They do not change `Object.prototype`. Callers who want those keys removed should pass the value to `sanitizeObject` from `@sgx4u/object`. This package does not offer that as an option.

<br />

<h2 id="functions">📘 Functions</h2>

### Text

- [`extractJson`](./src/extract-json/extract-json.md) returns the first JSON object or array, including a truncated one.
- [`repairJson`](./src/repair-json/repair-json.md) returns strict JSON text.
- [`parsePartialJson`](./src/parse-partial-json/parse-partial-json.md) parses JSON that may be cut off.
- [`parseLlmJson`](./src/parse-llm-json/parse-llm-json.md) extracts, repairs, parses, and validates.

### Factory

- [`createLlmJson`](./src/create-llm-json/create-llm-json.md) binds defaults for `parseLlmJson`.

### `@sgx4u/llm-json/stream`

- [`createJsonStream`](./src/create-json-stream/create-json-stream.md) parses one value from a stream of chunks.
- [`parseNdjsonStream`](./src/parse-ndjson-stream/parse-ndjson-stream.md) parses JSON Lines, including a last incomplete line.

<br />

<h2 id="errors">🚧 Errors</h2>

Invalid model text returns `undefined`, or a partial value when the text is only incomplete. These functions throw when a caller passes the wrong kind of argument. The message names the argument and the value received.

| Function                                                                                     | Error        | Why                                                                                                   |
| -------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| `extractJson`, `repairJson`                                                                  | `TypeError`  | `text` is not a string.                                                                               |
| `parsePartialJson`                                                                           | `TypeError`  | `text` is not a string, `options` is not an object, or `truncatedNumber` is not `"drop"` or `"keep"`. |
| `parsePartialJson`, `parseLlmJson`, `createLlmJson`, `createJsonStream`, `parseNdjsonStream` | `RangeError` | `maximumDepth` is not an integer greater than or equal to 1.                                          |
| `parseLlmJson`, `createLlmJson`                                                              | `TypeError`  | An option has the wrong type, or `schema` is not a Standard Schema.                                   |
| `createJsonStream`                                                                           | `TypeError`  | `emit` is not `"changes"` or `"every-chunk"`, or `source` is not a stream.                            |
| `parseNdjsonStream`                                                                          | `TypeError`  | `source` is not a stream or an async iterable.                                                        |

A Standard Schema `validate` function that throws does so on its own. The parser does not catch it.

<br />

<h2 id="configuration">⚙️ Configuration</h2>

`createLlmJson(options)` returns `{ parseLlmJson }`. A field on a single call replaces the stored one. Instances do not share objects.

### `schema`

- **Default:** omitted. The value is not validated.

### `repair`

- **Default:** `true`

### `partial`

- **Default:** `false`

### `maximumDepth`

- **Default:** `512`

`createJsonStream` uses the same `schema` and `maximumDepth` defaults. Its `emit` default is `"changes"`.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, and Node. It uses `JSON.parse`, `TextDecoder`, and web streams. It has no runtime dependencies. The scan is a single pass with an explicit stack. Nesting past `maximumDepth` returns `undefined` instead of growing the call stack.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
