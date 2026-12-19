# Function reference

Every function `@sgx4u/chunk` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                                       | What it does                                                                                                         |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`chunkMarkdown`](./src/chunk-markdown/chunk-markdown.ts)                                      | Splits a Markdown document into chunks of at most `maxTokens` tokens, in order, cutting between blocks where it can. |
| [`chunkText`](./src/chunk-text/chunk-text.ts)                                                  | Splits a text into chunks of at most `maxTokens` tokens, in order.                                                   |
| [`estimateTokenCount`](./src/estimate-token-count/estimate-token-count.ts)                     | Estimates how many tokens a language model would count for `text`, without a tokenizer.                              |
| [`truncateMarkdownToTokens`](./src/truncate-markdown-to-tokens/truncate-markdown-to-tokens.ts) | Shortens a Markdown document to a token limit by keeping its start and adding a note.                                |
