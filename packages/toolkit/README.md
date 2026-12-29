<div align="center">
<h1 align="center">🧰 @sgx4u/toolkit 🧰</h1>

<h3 align="center">Installs every <code>@sgx4u</code> library with one command.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/toolkit/v1/packages/toolkit/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">The source is on <a href="https://github.com/sgx4u/toolkit#readme">GitHub</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/toolkit` has no code of its own. It depends on every `@sgx4u` library, so one install brings all of them. You then import each library by its own name.

Use it to try the toolkit, or in a project that uses many of the libraries. A project that uses a few installs those by name, which keeps `node_modules` small. The bundle of an app is the same either way, because a bundler takes only what you import.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
npm install @sgx4u/toolkit    # npm
yarn add @sgx4u/toolkit       # yarn
pnpm add @sgx4u/toolkit       # pnpm, after the setting below
```

Requires Node `>=22.12`.

**With pnpm,** a project can import only the packages it names itself. Add this to its `pnpm-workspace.yaml` first, so it can import the libraries this package brings:

```yaml
publicHoistPattern:
    - "@sgx4u/*"
```

**With Yarn Plug'n'Play,** the same limit applies. Set `nodeLinker: node-modules` in `.yarnrc.yml`, or install the libraries by name.

**In a library you publish,** depend on each `@sgx4u` library by name, so the people who install it get only what it uses.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { chunk } from "@sgx4u/array";
import { slugify } from "@sgx4u/string";
```

There is nothing to import from `@sgx4u/toolkit` itself.

<br />

<h2 id="versions">🔄 Versions</h2>

This package accepts every new minor and patch version of each library. A lockfile keeps the versions you have until you update them, with `npm update` or `pnpm update --depth Infinity`. A new library, or a new major version of one, comes with a new version of this package.

<br />

<h2 id="libraries">📦 Libraries</h2>

### Values and data

- [`@sgx4u/array`](https://github.com/sgx4u/toolkit/tree/production/packages/array#readme) — Array helpers for grouping, sorting, sets, diffing, sampling and async work, and trees of plain objects: build, edit, search and total them.
- [`@sgx4u/object`](https://github.com/sgx4u/toolkit/tree/production/packages/object#readme) — Reads, writes, merges, compares and reshapes plain objects by key or by path, without changing them.
- [`@sgx4u/string`](https://github.com/sgx4u/toolkit/tree/production/packages/string#readme) — Grapheme-safe text helpers: case, slicing, search, wrapping, slugs and quoting, with hidden characters, emoji, and encodings such as Base64.
- [`@sgx4u/number`](https://github.com/sgx4u/toolkit/tree/production/packages/number#readme) — Decimal arithmetic, rounding, ranges and numbers read from text, with statistics, unit conversion and random numbers.
- [`@sgx4u/boolean`](https://github.com/sgx4u/toolkit/tree/production/packages/boolean#readme) — Reads a boolean from text, writes one as a word, and answers questions about lists of booleans and predicates.
- [`@sgx4u/date-time`](https://github.com/sgx4u/toolkit/tree/production/packages/date-time#readme) — Dates, durations, intervals, time zones, business time, cron, recurrence rules and English date phrases, with rules for your own holidays and the times of the sun and Moon.
- [`@sgx4u/json`](https://github.com/sgx4u/toolkit/tree/production/packages/json#readme) — Repairs and parses JSON from language models and streams, keeps types through it, and queries, patches and hashes it.
- [`@sgx4u/id`](https://github.com/sgx4u/toolkit/tree/production/packages/id#readme) — Creates and reads ids: UUIDs, ULIDs, nano ids, snowflakes, prefixed ids and readable codes, from the secure random source.
- [`@sgx4u/error`](https://github.com/sgx4u/toolkit/tree/production/packages/error#readme) — Turns any thrown value into an error, returns typed results, and writes errors as JSON.
- [`@sgx4u/types`](https://github.com/sgx4u/toolkit/tree/production/packages/types#readme) — Utility types for objects, unions, JSON, arrays, strings and paths, with no runtime code.

### Files, text and search

- [`@sgx4u/data-format`](https://github.com/sgx4u/toolkit/tree/production/packages/data-format#readme) — Reads and writes the files apps exchange: CSV, .env, INI, logfmt, subtitles, vCard, XML, YAML, TOML, Excel spreadsheets and ZIP archives.
- [`@sgx4u/file`](https://github.com/sgx4u/toolkit/tree/production/packages/file#readme) — Tells what a file is from its bytes, reads picture sizes, makes pictures smaller in the browser and checks accept lists, and on Node writes atomically, locks, and searches folders.
- [`@sgx4u/html`](https://github.com/sgx4u/toolkit/tree/production/packages/html#readme) — Parses, cleans, searches, shortens and writes HTML, reads page details, and works with robots.txt, sitemaps, RSS, Atom and JSON Feed.
- [`@sgx4u/markdown`](https://github.com/sgx4u/toolkit/tree/production/packages/markdown#readme) — Reads headings, sections, links, tables, code blocks and front matter from Markdown, changes its links, strips it to plain text, closes a cut-off reply, writes code blocks, tables and escaped text, and converts between Markdown and HTML.
- [`@sgx4u/search`](https://github.com/sgx4u/toolkit/tree/production/packages/search#readme) — Searches lists of text and objects: typo-tolerant search, query filters, facet counts, quote finding, fuzzy matches, BM25 ranking and rank fusion.
- [`@sgx4u/language`](https://github.com/sgx4u/toolkit/tree/production/packages/language#readme) — English word forms, numbers in words, syllables, readability and phonetic codes, plus stop words, keywords, profanity and language detection.

### People, places and money

- [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate#readme) — Checks the format of text: email, URL, UUID, IP address, IBAN, card number, postal code and more. Reads, formats and finds phone numbers of 245 countries, and parses, corrects and normalizes email addresses.
- [`@sgx4u/locale`](https://github.com/sgx4u/toolkit/tree/production/packages/locale#readme) — Countries, currencies, languages and subdivisions as typed data, translated ICU messages, and Indian identifiers, GST and UPI links.
- [`@sgx4u/geo`](https://github.com/sgx4u/toolkit/tree/production/packages/geo#readme) — Distances, bearings and areas on the earth, nearest-place search, geohashes, polylines, GeoJSON, map tiles and map links.
- [`@sgx4u/money`](https://github.com/sgx4u/toolkit/tree/production/packages/money#readme) — Adds, splits, taxes, discounts, converts, formats and parses money as exact integers of minor units, with loan, interest and rate of return calculations.

### Waiting and state

- [`@sgx4u/async`](https://github.com/sgx4u/toolkit/tree/production/packages/async#readme) — Retries, time limits, locks, queues and rate limits for async work, with debounce, throttle, memoize and in-memory or stored caches.
- [`@sgx4u/state`](https://github.com/sgx4u/toolkit/tree/production/packages/state#readme) — A typed event emitter, observable values, a small store, undo history and a flat state machine.

### Web and services

- [`@sgx4u/http`](https://github.com/sgx4u/toolkit/tree/production/packages/http#readme) — Everything for talking over HTTP: a typed fetch client, headers, cookies and CORS, URLs, event streams, WebSockets, file uploads, and safe requests to URLs from users.
- [`@sgx4u/browser`](https://github.com/sgx4u/toolkit/tree/production/packages/browser#readme) — Helpers for web pages: keyboard shortcuts that fit each computer and keyboard, and saving a file from the page.
- [`@sgx4u/security`](https://github.com/sgx4u/toolkit/tree/production/packages/security#readme) — Hashes, signs and encrypts on Web Crypto, makes one-time codes and JSON Web Tokens, hashes and scores passwords, decides who may do what, and hides personal data and secrets.
- [`@sgx4u/aws`](https://github.com/sgx4u/toolkit/tree/production/packages/aws#readme) — Signs AWS and S3-compatible requests, URLs, browser uploads and CloudFront access, reads AWS event streams and converts DynamoDB items, without the AWS SDK.
- [`@sgx4u/ai`](https://github.com/sgx4u/toolkit/tree/production/packages/ai#readme) — Works with language models: tool definitions and replies of every provider, prompts and messages, token counts, chunking to a token limit, and embeddings.
- [`@sgx4u/logger`](https://github.com/sgx4u/toolkit/tree/production/packages/logger#readme) — Structured logging: JSON lines or readable text with levels, fields for each request, whole errors and hidden secrets.

### Colors and codes

- [`@sgx4u/color`](https://github.com/sgx4u/toolkit/tree/production/packages/color#readme) — Reads, converts, adjusts and mixes CSS colors, makes scales and palettes, compares colors, and checks and fixes WCAG 2.2 contrast.
- [`@sgx4u/qr-code`](https://github.com/sgx4u/toolkit/tree/production/packages/qr-code#readme) — Makes QR codes and barcodes as modules or an SVG picture, QR codes also as text for a terminal, and writes the text that joins a Wi-Fi network.

### Command line and code tools

- [`@sgx4u/cli`](https://github.com/sgx4u/toolkit/tree/production/packages/cli#readme) — Everything for a command line program: typed options and commands with help text, prompts and spinners, running other commands, and POSIX shell text.
- [`@sgx4u/code`](https://github.com/sgx4u/toolkit/tree/production/packages/code#readme) — Helpers for tools that work on source code: text diffs and patches, commit messages and ignore rules, globs, and versions.
- [`@sgx4u/codemap`](https://github.com/sgx4u/toolkit/tree/production/packages/codemap#readme) — Turns a TypeScript repository into a drill-down code map, checks its agent-written notes and its docs in CI, and draws it as one HTML file.

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh

The MIT license covers the code. Some libraries contain data under the terms of its source; [Third-party notices](https://github.com/sgx4u/toolkit/blob/production/THIRD_PARTY_NOTICES.md) lists them.
