# @sgx4u/ai

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Tools, replies and errors: 11 functions that convert a JSON Schema or a Standard JSON Schema to what OpenAI, Anthropic, Gemini or MCP accepts, with a list of what changed, build the tool definition, the output format and the tool choice, read a plain or streamed reply of any provider as one shape with the sources it cites and where, calculate what a reply cost from your prices, remove the nulls a strict tool adds to arguments, and read what an error means and how long Gemini asks to wait.
    - Prompts and messages: 29 functions that fill templates, convert one message list to and from the OpenAI, Anthropic and Gemini shapes, write the results of tools and MCP tools, check and repair a chat, keep it within a token budget, wrap untrusted text, and read tags, choices and citations in a reply.
    - Token counts: 2 functions that say how many tokens a text is: an exact count for OpenAI's `o200k_base` encoding, and a quick estimate for any model.
    - Chunking and shortening: 21 functions that split plain text, Markdown, source code, diffs, HTML, JSON, tables, subtitle transcripts, segments, embedded sentences and chat histories into chunks that fit a token limit, widen or join retrieved chunks, cut a text, a Markdown document, a diff, a chat history or a JSON value down to a limit, group items into batches, and pick passages that fit a budget or differ from each other.
    - Embeddings: 19 functions for vector math, exact nearest-vector search and an index, merging of search scores, dropping near copies, compact storage, clustering and grouping, and batched, cached embedding with your own model call.
    - Coming from `@sgx4u/chunk-toolkit`: every function is here, `estimateTokenCount` too. Without a `countTokens` option the estimate counts digits, symbols and capitals higher, so a text can give more and smaller chunks.
