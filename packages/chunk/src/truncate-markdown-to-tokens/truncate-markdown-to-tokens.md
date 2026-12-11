# `truncateMarkdownToTokens`

Keeps a token-bounded prefix of Markdown and appends one omission marker.

## Import

```ts
import { truncateMarkdownToTokens } from "@sgx4u/chunk";
```

## Signature

```ts
function truncateMarkdownToTokens(
    truncateArguments: TruncateMarkdownToTokensArgumentsType,
): TruncateMarkdownToTokensResultType;
```

## Parameters

### `markdown`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The document to trim. When it already fits, the same string is returned.

### `maxTokens`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Hard ceiling for the returned document, including the marker. Must be a positive integer. `estimatedTokens` is always less than or equal to this.

### `countTokens`

- **Type:** `(text: string) => number`
- **Required:** no
- **Default:** `estimateTokenCount`
- **Meaning:** Counts the budget, the marker, the omitted suffix, and `estimatedTokens`. A longer text must not count fewer tokens than a text it starts with. See [Cost and custom counters](#cost-and-custom-counters).

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** `"en"`
- **Meaning:** BCP 47 tag passed to `Intl.Segmenter` for sentence and grapheme boundaries when a paragraph, list item, or blockquote is split.

### `marker`

- **Type:** `((omitted: { blocks: number; tokens: number }) => string) | null`
- **Required:** no
- **Default:** `` (omitted) => `<!-- truncated: ${omitted.blocks} blocks, ~${omitted.tokens} tokens omitted -->` ``
- **Meaning:** Builds the one marker appended after a truncated document. `blocks` counts blocks that were not kept in full. `tokens` is `countTokens` of the source suffix that was dropped. `null` appends nothing. The marker's own tokens count toward `maxTokens`. Jina Reader and Firecrawl use a similar max-token cut ([Jina Reader](https://github.com/jina-ai/reader/blob/main/README.md), [Firecrawl](https://docs.firecrawl.dev/llms-full.txt)).

### `minimumCodeLines`

- **Type:** `number`
- **Required:** no
- **Default:** `3`
- **Meaning:** Code lines a partial fence must keep, besides the opening and closing lines. A fence with fewer lines, or one that cannot fit this many, is dropped. Must be a positive integer.

## Examples

```ts
truncateMarkdownToTokens({
    markdown: "# Title\n\nShort paragraph.\n",
    maxTokens: 100,
    countTokens: (value) => value.trim().split(/\s+/).filter(Boolean).length,
});
// { markdown: "# Title\n\nShort paragraph.\n", truncated: false, omittedBlocks: 0, estimatedTokens: 4 }

truncateMarkdownToTokens({
    markdown: "Alpha beta gamma.\n\nDelta epsilon zeta.\n",
    maxTokens: 4,
    countTokens: (value) => value.trim().split(/\s+/).filter(Boolean).length,
    marker: null,
});
// { markdown: "Alpha beta gamma.\n\n", truncated: true, omittedBlocks: 1, estimatedTokens: 3 }
```

## Edge cases

Blocks are added in order. The first block that does not fit is split once, and nothing after it is kept. A table keeps its header and separator and at least one body row, or the table is dropped. A code fence is re-closed with the same fence string and the document's own line break. A paragraph, list item, or blockquote splits on the last sentence boundary that fits, or the block is dropped. A fence inside a list item or blockquote, a quote nested in either included, is cut by lines like any other fence, and re-closed with the item's indent and every `> ` marker, so the result never ends inside open code. Sentence and grapheme boundaries use `locale`, which defaults to `"en"`. `createChunker(...).truncateMarkdownToTokens` uses the chunker's locale when the call omits `locale`. The result does not end on a heading. Without the marker, the output is a prefix of the input except when a code fence was re-closed. Empty text is returned unchanged with `truncated: false`. A `marker` that cannot fit inside `maxTokens` throws `RangeError`. `maxTokens` or `minimumCodeLines` that is not a positive integer throws `RangeError`. A non-string `markdown`, a `countTokens` that is not a function, a `locale` that is not a string, a `marker` that is not a function or `null`, or a `marker` that returns a non-string throws `TypeError`. A `locale` tag `Intl.Segmenter` rejects throws `RangeError`.

## Cost and custom counters

The work grows with the document length, not with the number of places the document could be cut. The function bisects the cut points on the source prefix alone, then tries the few longest cuts that fit before the marker is added, and calls `countTokens` about 20 to 40 times, each on at most the whole document. Earlier versions scored every cut point against the whole document, so a 5,000-row table or a 20,000-line code block took seconds.

The shortcut is exact when appending text never lowers `countTokens`. `estimateTokenCount`, word counts, character counts, and real tokenizers all satisfy that, and the result is the same as scoring every cut. The marker may be shorter at a later cut, for example when `omitted.tokens` drops from 1000 to 999, and that is still handled. A counter that gives a shorter text more tokens than a text it starts with can make the search skip the longest cut that fits and return a shorter one. The returned `markdown` is always counted with your `countTokens`, and `estimatedTokens` never exceeds `maxTokens`.

## Related

- [`chunkMarkdown`](../chunk-markdown/chunk-markdown.md) returns every chunk instead of one prefix.
- [`estimateTokenCount`](../estimate-token-count/estimate-token-count.md) is the default counter.
