# `chunkText`

Splits text into token-bounded chunks with source offsets.

## Import

```ts
import { chunkText } from "@sgx4u/chunk";
```

## Signature

```ts
function chunkText(chunkTextArguments: ChunkArgumentsType): ChunkType[];
```

## Parameters

### `text`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The document to split. `ChunkType.text` is `text.slice(start, end)`.

### `maxTokens`

- **Type:** `number`
- **Required:** no
- **Default:** `800`
- **Meaning:** Hard ceiling for each chunk's `tokenCount`. Must be a positive integer.

### `overlapTokens`

- **Type:** `number`
- **Required:** no
- **Default:** `120`
- **Meaning:** Maximum overlap with the previous chunk, in tokens. The overlap starts on a sentence boundary and is shrunk so the chunk still fits in `maxTokens`. Must be an integer greater than or equal to 0 and less than `maxTokens`.

### `countTokens`

- **Type:** `(text: string) => number`
- **Required:** no
- **Default:** `estimateTokenCount`
- **Meaning:** Counts tokens for the ceiling, the overlap, and `ChunkType.tokenCount`. The return value must be a non-negative finite number. A longer text must never count fewer tokens than a text it starts or ends with. Packing uses a doubling search and a bisection that grow text at the end, and the overlap search grows it at the front; both rely on that. Pass a real tokenizer when you have one.

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** `"en"`
- **Meaning:** BCP 47 tag passed to `Intl.Segmenter` for sentence, word, and grapheme boundaries.

### `preset`

- **Type:** `"default" | "openai"`
- **Required:** no
- **Default:** `"default"`
- **Meaning:** `"default"` is 800 tokens with 120 of overlap. `"openai"` is 800 with 400, matching OpenAI file search `auto`. An explicit `maxTokens` or `overlapTokens` on the same call replaces the preset number. LangChain's text splitters and LlamaIndex's sentence splitter use a similar size-plus-overlap pair ([LangChain JS](https://github.com/langchain-ai/langchainjs/blob/main/libs/langchain-textsplitters/src/text_splitter.ts), [LlamaIndex](https://github.com/run-llama/llama_index/blob/main/llama-index-core/llama_index/core/node_parser/text/sentence.py), [OpenAI file search](https://developers.openai.com/api/reference/resources/vector_stores/subresources/files/methods/create.md)).

## Examples

```ts
chunkText({ text: "hello", maxTokens: 10, overlapTokens: 0 });
// [{ text: "hello", index: 0, start: 0, end: 5, tokenCount: 2, headingPath: [] }]

chunkText({ text: "   " });
// []
```

## Edge cases

Empty or whitespace-only text returns `[]`, and a run of whitespace too long for one chunk is dropped rather than returned as a chunk of its own. The split order is a blank line, then a line break, then a sentence, then a word, then a grapheme, and adjacent pieces are packed up to `maxTokens`. A document that already fits is returned as one chunk without packing. Later chunks leave room for `overlapTokens` so the overlap can be added without passing the ceiling. With `overlapTokens` 0 the spans do not overlap and cover every character that is not whitespace. A chunk never splits a surrogate pair or a grapheme cluster. A grapheme whose token count is above `maxTokens` throws `RangeError`. `maxTokens` that is not a positive integer, or `overlapTokens` that is negative, not an integer, or greater than or equal to `maxTokens`, throws `RangeError`. `countTokens` returning a negative or non-finite number throws `RangeError`. A non-object options value, a non-string `text`, a `countTokens` that is not a function, a `locale` that is not a string, or a `preset` other than `"default"` or `"openai"` throws `TypeError`. A `locale` tag `Intl.Segmenter` rejects throws `RangeError`. The input string is not changed.

## Related

- [`chunkMarkdown`](../chunk-markdown/chunk-markdown.md) keeps fenced code, tables, list items, and heading paths.
- [`estimateTokenCount`](../estimate-token-count/estimate-token-count.md) is the default counter.
- [`createChunker`](../create-chunker/create-chunker.md) binds these options once.
