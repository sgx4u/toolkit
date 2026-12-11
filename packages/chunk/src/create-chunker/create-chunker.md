# `createChunker`

Returns chunking functions with `config` bound in as the defaults.

## Import

```ts
import { createChunker } from "@sgx4u/chunk";
```

## Signature

```ts
function createChunker(config?: CreateChunkerArgumentsType): ChunkerType;
```

## Parameters

### `maxTokens`

- **Type:** `number`
- **Required:** no
- **Default:** `800`
- **Meaning:** Default ceiling for `chunkText`, `chunkMarkdown`, and `truncateMarkdownToTokens`.

### `overlapTokens`

- **Type:** `number`
- **Required:** no
- **Default:** `120`
- **Meaning:** Default overlap for the chunk functions. Truncation does not use it.

### `countTokens`

- **Type:** `(text: string) => number`
- **Required:** no
- **Default:** `estimateTokenCount`
- **Meaning:** Default counter for every returned function.

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** `"en"`
- **Meaning:** Default segmenter locale for the chunk functions. The returned `truncateMarkdownToTokens` uses it when it splits a paragraph, list item, or blockquote, unless that call passes its own `locale`.

### `preset`

- **Type:** `"default" | "openai"`
- **Required:** no
- **Default:** `"default"`
- **Meaning:** Applied before the explicit sizes on this object. The token budget is `maxTokens` on a later call, then a `maxTokens` stored here, then that call's `preset`, then this `preset`, then 800. `overlapTokens` uses the same order, so a preset still supplies the size that was not set explicitly. A later `preset` does not replace a `maxTokens` or `overlapTokens` that was set explicitly.

## Examples

```ts
const chunker = createChunker({ maxTokens: 200, overlapTokens: 20 });
chunker.chunkText({ text: "hello" });
// one chunk, tokenCount from estimateTokenCount

chunker.truncateMarkdownToTokens({ markdown: "hello", marker: null });
// the bound maxTokens is 200
```

## Edge cases

Validation runs when the chunker is created. A bad size, counter, locale, or preset throws before the chunker is returned, with the same `RangeError` and `TypeError` cases as `chunkText`. A defined field on a later call replaces the stored default. An omitted field, or one set to `undefined`, keeps the stored default. `null` throws for a size, `countTokens`, `locale`, or `preset`. `marker: null` still means no marker. A later `preset` does not replace a `maxTokens` or `overlapTokens` that was set explicitly; it still supplies the other size when that size was not set explicitly. If that overlap is not less than the winning `maxTokens`, the call throws `RangeError`. Two chunkers do not share option objects, and creating one does not change `chunkText` imported from the package root. `truncateMarkdownToTokens` on the chunker may omit `maxTokens`; the stored ceiling is used. Passing `marker`, `countTokens`, `locale`, or `minimumCodeLines` on that call replaces only that call.

## Related

- [`chunkText`](../chunk-text/chunk-text.md) and [`chunkMarkdown`](../chunk-markdown/chunk-markdown.md) are the unbound functions.
- [`truncateMarkdownToTokens`](../truncate-markdown-to-tokens/truncate-markdown-to-tokens.md) defaults to locale `"en"` when it is called on its own, and accepts `locale` to change that.
