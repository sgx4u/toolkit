# `chunkMarkdown`

Splits Markdown into token-bounded chunks with heading paths.

## Import

```ts
import { chunkMarkdown } from "@sgx4u/chunk";
```

## Signature

```ts
function chunkMarkdown(chunkMarkdownArguments: ChunkArgumentsType): ChunkType[];
```

## Parameters

### `text`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The Markdown document. The other fields are the same as `chunkText`.

### `maxTokens`

- **Type:** `number`
- **Required:** no
- **Default:** `800`
- **Meaning:** Hard ceiling for each chunk's `tokenCount`.

### `overlapTokens`

- **Type:** `number`
- **Required:** no
- **Default:** `120`
- **Meaning:** Maximum sentence-aligned overlap. Overlap is not extended through a reconstructed fence or table, and it does not start inside a code fence, table, or list item, or inside a fence in a blockquote.

### `countTokens`

- **Type:** `(text: string) => number`
- **Required:** no
- **Default:** `estimateTokenCount`
- **Meaning:** Same contract as `chunkText`.

### `locale`

- **Type:** `string`
- **Required:** no
- **Default:** `"en"`
- **Meaning:** BCP 47 tag for sentence, word, and grapheme boundaries.

### `preset`

- **Type:** `"default" | "openai"`
- **Required:** no
- **Default:** `"default"`
- **Meaning:** Same size pairs as `chunkText`.

## Examples

```ts
chunkMarkdown({
    text: "# Guide\n\nHello there.\n",
    maxTokens: 50,
    overlapTokens: 0,
});
// one chunk whose headingPath is ["Guide"]

chunkMarkdown({ text: "\n\n" });
// []
```

## Edge cases

ATX and setext headings stay with the content that follows them when that content fits in the same chunk. A heading that does not fit after other content starts the next chunk whole; a heading is cut only when it alone is longer than `maxTokens`, and then only at the start of a chunk. `headingPath` is the outline at the start of the chunk, outermost title first, without `#` marks or the setext underline. When overlap moves that start backward, the path follows the new start. A fenced code block, GFM table, or list item is kept whole until that block alone exceeds `maxTokens`. A fence then splits on lines and each part is reopened with the same fence string and info string, and closed again. A fence inside a list item or blockquote, a quote nested in either included, splits the same way, and its reopened and closing lines keep the item's indent and every `> ` marker. A list item ends at the first line after a blank line that is not indented to the item's content, as in CommonMark: a tab reaches the next column stop of 4, and a marker followed by five or more spaces starts its content one column after the marker. A GFM delimiter row needs one hyphen per cell and as many cells as the header, and a pipe after an odd number of backslashes does not split a cell. A table splits on body rows and repeats the header and separator rows. `start` and `end` still point at the original span, so `text` is longer than `text.slice(start, end)` for those parts. A code line or table row that cannot fit even with its fence or header is split as plain text. Indented code blocks and raw HTML are treated as paragraphs. Empty or whitespace-only text returns `[]`, and no chunk is only whitespace. A document that already fits is returned as one chunk. Prose that does not fit the room left in a chunk is cut at a sentence or a word, never inside a word: the chunk closes early and the word starts the next one. A word is cut only when it alone is longer than a whole chunk. A fence reopened after a split closes and reopens with the line break the document uses, so a CRLF document stays CRLF. Packing and the split of a fence or table search from the start of the group in doubling steps and then bisect, so the number of `countTokens` calls and the text they count grow with the answer, not with the length of the document. The same `RangeError` and `TypeError` cases as `chunkText` apply, and the message names `text` for a non-string document.

## Related

- [`chunkText`](../chunk-text/chunk-text.md) is the same split for text that is not Markdown.
- [`truncateMarkdownToTokens`](../truncate-markdown-to-tokens/truncate-markdown-to-tokens.md) keeps one prefix instead of a list of chunks.
