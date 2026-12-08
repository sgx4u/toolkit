<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/tool-schema 🌟</h1>

<h3 align="center">Turns a Standard JSON Schema or a plain JSON Schema into a provider-correct schema for OpenAI, Anthropic, Gemini, and MCP, and reports every lossy change.</h3>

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

`@sgx4u/tool-schema` turns one schema into JSON Schema a provider will accept for tools or structured output, and lists every keyword it had to drop or rewrite. It does not call a provider, validate a model reply, or generate TypeScript.

Zod 4, Zod Mini, ArkType, and Valibot (through `toStandardJsonSchema()` from `@valibot/to-json-schema`) expose Standard JSON Schema. This package calls that converter. A plain JSON Schema object works too. Libraries that do not implement Standard JSON Schema are out of scope: pass a JSON Schema object instead.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/tool-schema       # pnpm
npm install @sgx4u/tool-schema    # npm
yarn add @sgx4u/tool-schema       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). The runtime dependency is `@sgx4u/object` (`isPlainObject`, and `formatJSONPointer` / `parseJSONPointer` from `@sgx4u/object/json-patch`).

Import one provider when that is all you need:

```ts
import { toOpenAIToolSchema } from "@sgx4u/tool-schema/openai";
import { toAnthropicToolSchema } from "@sgx4u/tool-schema/anthropic";
import { toGeminiToolSchema } from "@sgx4u/tool-schema/gemini";
import { toMCPToolSchema } from "@sgx4u/tool-schema/mcp";
```

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { createToolSchema, toTool, toToolSchema } from "@sgx4u/tool-schema";

const converted = toToolSchema({
    schema: {
        type: "object",
        properties: {
            city: { type: "string", maxLength: 40 },
        },
    },
    provider: "openai",
});
// converted.jsonSchema.properties.city.type is ["string", "null"]
// additionalProperties is false, and required lists "city"

const tool = toTool({
    name: "get_weather",
    description: "Weather for a city",
    schema: {
        type: "object",
        properties: { city: { type: "string" } },
        required: ["city"],
    },
    provider: "openai",
});
// tool.tool is the Responses API shape, with strict: true

const anthropic = createToolSchema({ provider: "anthropic", lossy: "drop" });
anthropic.toToolSchema({
    schema: {
        type: "object",
        properties: { city: { type: "string", minLength: 1 } },
    },
});
```

<br />

<h2 id="compatibility">🔎 Compatibility</h2>

For a Standard JSON Schema object, tool parameters use `jsonSchema.input` and structured output uses `jsonSchema.output`. The call is `{ target: "draft-2020-12" }`, then `"draft-07"` when the library throws or returns a non-object.

Verified against the Standard JSON Schema docs on 30 Nov 2026 ([standardschema.dev/json-schema](https://standardschema.dev/json-schema)):

| Library                    | What works                                                              |
| -------------------------- | ----------------------------------------------------------------------- |
| Zod 4.2+ and Zod Mini 4.2+ | `schema["~standard"].jsonSchema` directly                               |
| ArkType 2.1.28+            | `schema["~standard"].jsonSchema` directly                               |
| Valibot 1.2+               | only after `toStandardJsonSchema()` from `@valibot/to-json-schema` 1.5+ |

A hand-written JSON Schema object does not need a library. Pass the object as `schema`.

<br />

<h2 id="providers">📘 Providers</h2>

Rules were checked on `2026-11-30` (`rulesCheckedAt`).

### OpenAI strict

[Structured outputs](https://platform.openai.com/docs/guides/structured-outputs) and [function calling](https://platform.openai.com/docs/guides/function-calling). Every object gets `additionalProperties: false`, and every property is listed in `required`. An optional property becomes a union with `null`, and its `enum`, `const`, or `anyOf` is widened to allow `null` too, so the schema agrees with itself and a JSON Schema validator accepts the `null`. `nullable: true` becomes that union. `oneOf` becomes `anyOf`. The root must be an object and must not use `anyOf`. Local `$ref` and `$defs` stay, including recursion. A root `definitions` moves into `$defs`, and `#/definitions/...` references are rewritten to `#/$defs/...`. A reference to a `definitions` name that `$defs` already has is removed with a warning instead of being pointed at the other schema.

`fineTuned: true` also drops `minLength`, `maxLength`, `pattern`, `format`, numeric bounds (including `exclusiveMinimum` and `exclusiveMaximum`), `patternProperties`, `minItems`, and `maxItems`. The fine-tuned list on the structured-outputs page names `minimum`, `maximum`, and `multipleOf`, and does not name the exclusive bounds. This package drops those too.

Warnings, without changing the schema, fire above 5000 properties, 10 nesting levels, 1000 enum values, 120,000 characters across names and enum or const values, and 15,000 characters for one enum with more than 250 values.

`toTool` defaults to the Responses API flat tool. `format: "chat-completions"` nests the same fields under `function`, matching the [Chat Completions create reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) and the [migration guide](https://developers.openai.com/api/docs/guides/migrate-to-responses). `strict` is inside `function` for Chat Completions and beside `name` for Responses. Names match `^[a-zA-Z0-9_-]{1,64}$`.

### Anthropic strict

[Structured outputs](https://docs.claude.com/en/docs/build-with-claude/structured-outputs). Basic types, primitive `enum` and `const`, `anyOf`, non-conflicting `allOf`, local `$ref` / `$defs` / `definitions`, `default`, and the listed string formats stay. `oneOf` becomes `anyOf`. Numeric bounds, string lengths, and array limits other than `minItems` of 0 or 1 are removed. A pattern with a backreference, lookaround, or `\b` / `\B` is removed. A recursive schema is removed, and `lossy: "error"` then withholds the schema. Object nodes get `additionalProperties: false`.

`checkToolSchema` with `schemas` warns above 20 strict tools, 24 optional parameters, or 16 union-typed parameters in that request. Names match `^[a-zA-Z0-9_-]{1,128}$` ([define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)).

### Gemini

[Structured output](https://ai.google.dev/gemini-api/docs/structured-output). The schema is JSON Schema for `parametersJsonSchema` or `responseJsonSchema`, not the legacy OpenAPI `parameters` / `responseSchema` pair. Those two fields are mutually exclusive. `minLength`, `maxLength`, `minProperties`, `maxProperties`, `uniqueItems`, `contains`, `minContains`, and `maxContains` are removed because Google strips them. `pattern` is not in the supported list and is not in the stripped list, so it is removed too. `const` becomes `enum`. `$ref` stays. A recursive `$ref` warns: required recursion can return `400 INVALID_ARGUMENT`. A root `definitions` moves into `$defs`, and `#/definitions/...` references are rewritten to `#/$defs/...`. A reference to a `definitions` name that `$defs` already has is removed with a warning instead of being pointed at the other schema.

Google does not publish a numeric depth. Nesting past 10 levels warns and asks you to flatten. Names start with a letter or underscore and then use letters, digits, underscores, dots, colons, or dashes, at most 128 characters.

### MCP

[Tools, revision 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). `inputSchema` and `outputSchema` are JSON Schema objects. The dialect defaults to 2020-12 when `$schema` is absent. A root whose `type` is not `"object"` is copied unchanged and reported. `io: "output"` puts the copy on `outputSchema`. Names SHOULD be 1 to 128 characters of letters, digits, underscores, hyphens, or dots. This package treats a name outside that set as invalid.

<br />

<h2 id="lossy">📉 Lossy changes</h2>

`lossy` defaults to `"describe"`.

| Mode         | What the caller gets                                                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `"drop"`     | The keyword is removed. The warning action is `"dropped"`.                                                                               |
| `"describe"` | The keyword is removed, and a plain sentence is appended to that node's `description`. The action is `"described"`.                      |
| `"error"`    | `jsonSchema` is `undefined` when a keyword would be dropped or a lossy rewrite would run. The warnings still say why. Nothing is thrown. |

OpenAI's required-field and `additionalProperties: false` normalization still runs in `"error"` mode. It is how strict mode encodes the same object. Replacing a schema-valued `additionalProperties` does withhold the schema in `"error"` mode, because that schema is lost. `oneOf` rewritten to `anyOf` also withholds it, because the exclusive union is lost.

A pure annotation (`$schema`, `$id`, `$comment`, `$anchor`, `$vocabulary`, `examples`, `example`, `deprecated`, `readOnly`, `writeOnly`) is dropped in every mode without a sentence, because nothing a model must follow is lost. The warning action is `"dropped"`, and `"error"` mode does not withhold the schema for it. Zod emits `$schema` on every schema, so a sentence for it would land in every description.

A limit warning uses action `"warned"` and leaves the schema in place.

A schema whose objects and arrays nest more than 500 levels deep is not converted: `jsonSchema` is `undefined` and one warning says why. The conversion recurses once per level, and a schema a couple of thousand levels deep would otherwise overflow the stack. No provider accepts anything near that depth.

<br />

<h2 id="functions">📘 Functions</h2>

### Root

- [`toToolSchema`](./src/to-tool-schema/to-tool-schema.md) turns a schema into provider JSON Schema and lists every lossy change.
- [`toTool`](./src/to-tool/to-tool.md) builds one provider tool definition.
- [`checkToolSchema`](./src/check-tool-schema/check-tool-schema.md) lists the warnings without returning the schema.
- [`createToolSchema`](./src/create-tool-schema/create-tool-schema.md) binds `provider`, `lossy`, and `io`.

### `@sgx4u/tool-schema/openai`

- [`toOpenAIToolSchema`](./src/to-openai-tool-schema/to-openai-tool-schema.md)
- [`toOpenAITool`](./src/to-openai-tool/to-openai-tool.md)
- [`checkOpenAIToolSchema`](./src/check-openai-tool-schema/check-openai-tool-schema.md)

### `@sgx4u/tool-schema/anthropic`

- [`toAnthropicToolSchema`](./src/to-anthropic-tool-schema/to-anthropic-tool-schema.md)
- [`toAnthropicTool`](./src/to-anthropic-tool/to-anthropic-tool.md)
- [`checkAnthropicToolSchema`](./src/check-anthropic-tool-schema/check-anthropic-tool-schema.md)

### `@sgx4u/tool-schema/gemini`

- [`toGeminiToolSchema`](./src/to-gemini-tool-schema/to-gemini-tool-schema.md)
- [`toGeminiTool`](./src/to-gemini-tool/to-gemini-tool.md)
- [`checkGeminiToolSchema`](./src/check-gemini-tool-schema/check-gemini-tool-schema.md)

### `@sgx4u/tool-schema/mcp`

- [`toMCPToolSchema`](./src/to-mcp-tool-schema/to-mcp-tool-schema.md)
- [`toMCPTool`](./src/to-mcp-tool/to-mcp-tool.md)
- [`checkMCPToolSchema`](./src/check-mcp-tool-schema/check-mcp-tool-schema.md)

<br />

<h2 id="errors">🚧 Errors</h2>

A value that is not a Standard JSON Schema or a plain JSON Schema object returns `undefined`. An invalid tool name returns `undefined`. `"error"` returns a result whose `jsonSchema` or `tool` is `undefined`.

These throws are programming mistakes. The message names the argument and the received value.

| Function                                                                | Error       | Why                                                                                                               |
| ----------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `toToolSchema`, `toTool`, `checkToolSchema`, and each provider function | `TypeError` | `options` is not an object, `schema` is missing, or `provider`, `lossy`, `io`, or `fineTuned` has the wrong type. |
| `toTool` and `toOpenAITool`                                             | `TypeError` | `description` is not a string, or `format` is not `"responses"` or `"chat-completions"`.                          |
| `toTool`                                                                | `TypeError` | `format` is set for a provider other than OpenAI.                                                                 |
| `checkToolSchema`                                                       | `TypeError` | `schemas` is present and is not an array.                                                                         |
| `createToolSchema`                                                      | `TypeError` | `options` is not an object, or a bound option has the wrong type. Thrown at creation.                             |

<br />

<h2 id="configuration">⚙️ Configuration</h2>

`createToolSchema({ provider, lossy, io, fineTuned })` returns `{ toToolSchema, toTool, checkToolSchema }`. A field on one call replaces the stored default. `provider` stays bound. Instances do not share objects, and creating one does not change the package functions.

### `provider`

- **Default:** required

### `lossy`

- **Default:** `"describe"`

### `io`

- **Default:** `"input"`

### `fineTuned`

- **Default:** `false`

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, Deno, Bun, and Node. It uses JSON objects and `@sgx4u/object`. It does not use Node built-ins, the network, or a provider API.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
