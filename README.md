<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="./logo.svg" width="75" alt="SGX4U" />
    </a>

<h1 align="center">⚙️ @sgx4u/toolkit ⚙️</h1>

<h3 align="center">Public Turborepo of shared <a href="https://www.npmjs.com/search?q=%40sgx4u"><code>@sgx4u</code></a> packages.</h3>

<p align="center">
    <a href="./.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-22.22%20%7C%2024.11%20%7C%2026-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node 22.22, 24.11, or 26" /></a>
</p>

<p align="center">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white" alt="pnpm" />
    <img src="https://img.shields.io/badge/Turborepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white" alt="Turborepo" />
    <img src="https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white" alt="ESLint" />
    <img src="https://img.shields.io/badge/Prettier-F7B93E?style=for-the-badge&logo=prettier&logoColor=white" alt="Prettier" />
    <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
</p>

<p align="center">
    <a href="./CONTRIBUTING.md">Contributing</a>
    &middot;
    <a href="./CHANGELOG.md">Changelog</a>
    &middot;
    <a href="./.github/ISSUE_TEMPLATE/bug-report.yml">Report a bug</a>
    &middot;
    <a href="./.github/ISSUE_TEMPLATE/feature.yml">Request a feature</a>
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [About](#about)
- [Packages](#packages)
- [Runtimes](#runtimes)
- [Installation](#installation)
- [Usage](#usage)
- [Development](#development)
- [Releases](#releases)
- [Repository](#repository)
- [Contributing](#contributing)
- [License](#license)

<br />

<h2 id="about">💫 About</h2>

Libraries live in `packages/<name>`. A published library declares `"node": ">=22.12"`. It builds with tsdown and ships ESM and CommonJS. `import` resolves `dist/*.js` with `dist/*.d.ts`. `require` resolves `dist/*.cjs` with `dist/*.d.cts`. The `@sgx4u/source` export condition points at TypeScript source (`src/index.ts`). This workspace resolves it through `customConditions`. A published install uses `dist`. `@sgx4u/source` is workspace-only.

Inside this repo, a runtime dependency on another toolkit package uses `workspace:^`. Dev dependencies use `workspace:*`. Third-party versions live in the pnpm catalog in `pnpm-workspace.yaml`. Add a catalog entry when a package needs that dependency.

[`@sgx4u/toolkit`](./packages/toolkit/README.md) has no code. It depends on every library, so one install brings all of them, and `pnpm lint:repo` fails when a library is missing from it. The root workspace package is `@sgx4u/toolkit-root`. It is private and has no `version`, so it is never published.

<br />

<h2 id="packages">📦 Packages</h2>

Libraries live in `packages/<name>`, each with its own README. A library covers one area a developer looks for, such as `http` for everything that talks over HTTP. [`@sgx4u/toolkit`](./packages/toolkit/README.md) installs all of them at once.

### Values and data

- [`@sgx4u/array`](./packages/array/README.md) — Array helpers for grouping, sorting, sets, diffing, sampling and async work, and trees of plain objects: build, edit, search and total them.
- [`@sgx4u/object`](./packages/object/README.md) — Reads, writes, merges, compares and reshapes plain objects by key or by path, without changing them.
- [`@sgx4u/string`](./packages/string/README.md) — Grapheme-safe text helpers: case, slicing, search, wrapping, slugs and quoting, with hidden characters, emoji, and encodings such as Base64.
- [`@sgx4u/number`](./packages/number/README.md) — Decimal arithmetic, rounding, ranges and numbers read from text, with statistics, unit conversion and random numbers.
- [`@sgx4u/boolean`](./packages/boolean/README.md) — Reads a boolean from text, writes one as a word, and answers questions about lists of booleans and predicates.
- [`@sgx4u/date-time`](./packages/date-time/README.md) — Dates, durations, intervals, time zones, business time, cron, recurrence rules and English date phrases, with rules for your own holidays and the times of the sun and Moon.
- [`@sgx4u/json`](./packages/json/README.md) — Repairs and parses JSON from language models and streams, keeps types through it, and queries, patches and hashes it.
- [`@sgx4u/id`](./packages/id/README.md) — Creates and reads ids: UUIDs, ULIDs, nano ids, snowflakes, prefixed ids and readable codes, from the secure random source.
- [`@sgx4u/error`](./packages/error/README.md) — Turns any thrown value into an error, returns typed results, and writes errors as JSON.
- [`@sgx4u/types`](./packages/types/README.md) — Utility types for objects, unions, JSON, arrays, strings and paths, with no runtime code.

### Files, text and search

- [`@sgx4u/data-format`](./packages/data-format/README.md) — Reads and writes the files apps exchange: CSV, .env, INI, logfmt, subtitles, vCard, XML, YAML, TOML, Excel spreadsheets and ZIP archives.
- [`@sgx4u/file`](./packages/file/README.md) — Tells what a file is from its bytes, reads picture sizes, makes pictures smaller in the browser and checks accept lists, and on Node writes atomically, locks, and searches folders.
- [`@sgx4u/html`](./packages/html/README.md) — Parses, cleans, searches, shortens and writes HTML, reads page details, and works with robots.txt, sitemaps, RSS, Atom and JSON Feed.
- [`@sgx4u/markdown`](./packages/markdown/README.md) — Reads headings, sections, links, tables, code blocks and front matter from Markdown, changes its links, strips it to plain text, closes a cut-off reply, writes code blocks, tables and escaped text, and converts between Markdown and HTML.
- [`@sgx4u/search`](./packages/search/README.md) — Searches lists of text and objects: typo-tolerant search, query filters, facet counts, quote finding, fuzzy matches, BM25 ranking and rank fusion.
- [`@sgx4u/language`](./packages/language/README.md) — English word forms, numbers in words, syllables, readability and phonetic codes, plus stop words, keywords, profanity and language detection.

### People, places and money

- [`@sgx4u/validate`](./packages/validate/README.md) — Checks the format of text: email, URL, UUID, IP address, IBAN, card number, postal code and more. Reads, formats and finds phone numbers of 245 countries, and parses, corrects and normalizes email addresses.
- [`@sgx4u/locale`](./packages/locale/README.md) — Countries, currencies, languages and subdivisions as typed data, translated ICU messages, and Indian identifiers, GST and UPI links.
- [`@sgx4u/geo`](./packages/geo/README.md) — Distances, bearings and areas on the earth, nearest-place search, geohashes, polylines, GeoJSON, map tiles and map links.
- [`@sgx4u/money`](./packages/money/README.md) — Adds, splits, taxes, discounts, converts, formats and parses money as exact integers of minor units, with loan, interest and rate of return calculations.

### Waiting and state

- [`@sgx4u/async`](./packages/async/README.md) — Retries, time limits, locks, queues and rate limits for async work, with debounce, throttle, memoize and in-memory or stored caches.
- [`@sgx4u/state`](./packages/state/README.md) — A typed event emitter, observable values, a small store, undo history and a flat state machine.

### Web and services

- [`@sgx4u/http`](./packages/http/README.md) — Everything for talking over HTTP: a typed fetch client, headers, cookies and CORS, URLs, event streams, WebSockets, file uploads, and safe requests to URLs from users.
- [`@sgx4u/browser`](./packages/browser/README.md) — Helpers for web pages: keyboard shortcuts that fit each computer and keyboard, and saving a file from the page.
- [`@sgx4u/security`](./packages/security/README.md) — Hashes, signs and encrypts on Web Crypto, makes one-time codes and JSON Web Tokens, hashes and scores passwords, decides who may do what, and hides personal data and secrets.
- [`@sgx4u/aws`](./packages/aws/README.md) — Signs AWS and S3-compatible requests, URLs, browser uploads and CloudFront access, reads AWS event streams and converts DynamoDB items, without the AWS SDK.
- [`@sgx4u/ai`](./packages/ai/README.md) — Works with language models: tool definitions and replies of every provider, prompts and messages, token counts, chunking to a token limit, and embeddings.
- [`@sgx4u/logger`](./packages/logger/README.md) — Structured logging: JSON lines or readable text with levels, fields for each request, whole errors and hidden secrets.

### Colors and codes

- [`@sgx4u/color`](./packages/color/README.md) — Reads, converts, adjusts and mixes CSS colors, makes scales and palettes, compares colors, and checks and fixes WCAG 2.2 contrast.
- [`@sgx4u/qr-code`](./packages/qr-code/README.md) — Makes QR codes and barcodes as modules or an SVG picture, QR codes also as text for a terminal, and writes the text that joins a Wi-Fi network.

### Command line and code tools

- [`@sgx4u/cli`](./packages/cli/README.md) — Everything for a command line program: typed options and commands with help text, prompts and spinners, running other commands, and POSIX shell text.
- [`@sgx4u/code`](./packages/code/README.md) — Helpers for tools that work on source code: text diffs and patches, code highlighting, commit messages and ignore rules, globs, and versions.
- [`@sgx4u/codemap`](./packages/codemap/README.md) — Turns a TypeScript repository into a drill-down code map, checks its agent-written notes and its docs in CI, and draws it as one HTML file.

<br />

<h2 id="runtimes">🌐 Runtimes</h2>

Each library picks one runtime. `http` and `file` are `universal` and have a second import, `@sgx4u/http/node` and `@sgx4u/file/node`, for the functions that need Node.

| Runtime     | Choose it when                                                                           |
| ----------- | ---------------------------------------------------------------------------------------- |
| `universal` | The same source runs in browsers, workers, edge runtimes, and Node, using web standards. |
| `node`      | The code needs Node itself: processes, the filesystem, or another Node built-in.         |

`pnpm exec turbo gen package` writes the TypeScript preset, the tsdown platform, and the Vitest environment for the runtime you pick. Change those as a set.

`turbo boundaries` reads the tags in each package's `turbo.json`. A library carries one layout tag and one runtime tag, and each rule has to allow the dependency. A dependency matches an allow list when it carries at least one listed tag. The lists are explicit because an empty allow list permits every dependency.

| Source tag          | May depend on                                                 |
| ------------------- | ------------------------------------------------------------- |
| `runtime:universal` | `runtime:universal`, `layout:config`                          |
| `runtime:node`      | `runtime:universal`, `runtime:node`, `layout:config`          |
| `layout:package`    | `layout:package`, `layout:config`                             |
| `layout:config`     | Denies `layout:package`. Tooling may not depend on a library. |

- **`universal`** — TypeScript preset `library.json`; tsdown `platform` is `neutral`, the preset default.
- **`node`** — TypeScript presets `library.json`, then `node.json`; tsdown `platform` is `node`, passed as `{ platform: "node" }`.

Tests run in Node for both.

The presets are described in [`@sgx4u/tsconfig`](./config/tsconfig/README.md). tsdown builds CommonJS with the `node` platform for every runtime. [`@sgx4u/eslint-config`](./config/eslint-config/README.md) decides which imports `src` may use for each runtime.

<br />

<h2 id="installation">📥 Installation</h2>

Install a published library from the `@sgx4u` scope. A library is named `@sgx4u/<name>`, where `<name>` is its folder under `packages/`.

```sh
pnpm add @sgx4u/<name>       # pnpm
npm install @sgx4u/<name>    # npm
yarn add @sgx4u/<name>       # yarn
```

Or install every library with one command:

```sh
npm install @sgx4u/toolkit
```

You still import each library by its own name. With pnpm, this needs [one setting](./packages/toolkit/README.md#installation) first.

Node 22.12 or newer. `import` loads the ESM build. `require()` loads the CommonJS build.

<br />

<h2 id="usage">💡 Usage</h2>

Import the export you need from the package. The package README lists the exports and what each one does for a caller.

<br />

<h2 id="development">🛠️ Development</h2>

Install Node 24 (`.nvmrc`) and pnpm 11.25.0 (the `packageManager` field in `package.json`). The workspace `engines.node` range is `^22.22.1 || ^24.11.0 || >=26`. That is the range tsdown, ESLint, and lint-staged all accept. Node 24.0 through 24.10 is outside the range because tsdown requires 24.11 or newer on that line. A published library stays on `>=22.12`, which is the runtime it ships.

```sh
pnpm install
pnpm check
```

| Command          | What it runs                                                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`       | `turbo run dev`. The task stays running. A library that builds with tsdown runs `tsdown --watch`.                                                                                                                                                        |
| `pnpm lint`      | Package lint tasks, then `pnpm lint:repo`: root ESLint, Prettier, `turbo boundaries`, sherif, `scripts/check-package-rules.mjs`, and the function-list check. The root ESLint config ignores `packages/**` and `config/**`, so each file is linted once. |
| `pnpm typecheck` | Package typecheck tasks, then `tsc --noEmit` for the generator.                                                                                                                                                                                          |
| `pnpm test`      | Package tests, one package at a time, then `node --test` on `scripts/*.test.mjs`.                                                                                                                                                                        |
| `pnpm build`     | `turbo run build`.                                                                                                                                                                                                                                       |
| `pnpm check`     | Everything CI runs: `pnpm lint`, `pnpm typecheck`, `pnpm test`, then `turbo run check:package` (publint, attw, and `scripts/check-size-budget.mjs`: every size limit fitted to 2% headroom) and `scripts/check-pack.mjs`.                                |
| `pnpm size:fit`  | Builds the packages and rewrites every size limit to the smallest 0.01 kB step with at least 2% headroom. `pnpm size:fit <name>` does one package.                                                                                                       |
| `pnpm functions` | Writes the `FUNCTIONS.md` of each library under `packages/` and the function lines of its README from the JSDoc summaries.                                                                                                                               |
| `pnpm format`    | Prettier write. `pnpm lint` runs the Prettier check.                                                                                                                                                                                                     |

A pull request that changes what a caller of a released library can notice adds a changeset with `pnpm changeset`. A library before its first release gets none. The format is in [.changeset/README.md](./.changeset/README.md).

<br />

<h2 id="releases">🚀 Releases</h2>

| Branch                       | Role                                                                                                 | npm dist-tag                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `develop`                    | Default branch. Stable integration. Pull requests squash-merge here.                                 | Integration only.                                  |
| `beta`                       | Experimental line. It can move ahead of `develop`.                                                   | `beta`, snapshots `1.1.0-beta-<timestamp>`.        |
| `production`                 | Stable releases. Promote `develop` with a fast-forward push.                                         | `latest`, after the Version Packages pull request. |
| `release/<package>/v<major>` | One major of one library. Follows `production` while that major is the newest, then takes its fixes. | `latest-v<major>`, for fixes to an older major.    |

Pushes to `beta`, `production`, and `release/**` run [`.github/workflows/release.yml`](./.github/workflows/release.yml). Every publish waits until the owner approves the run in the `release` GitHub environment.

<h3 id="first-release-of-a-library">First release of a library</h3>

Only the owner publishes. Run these steps once per library, after its pull request is merged into `develop`, with npm CLI 11.15 or newer (older versions have no `--allow-publish`) and `npm login` done. A library goes after the toolkit libraries it depends on.

1. Start from a clean checkout of `develop` and install: `git switch develop`, `git pull`, then `pnpm install --frozen-lockfile`.
2. Build the library: `pnpm exec turbo run build --filter=@sgx4u/<name>`.
3. Publish `1.1.0`: `pnpm --filter @sgx4u/<name> publish --no-git-checks`. Use pnpm, not npm: pnpm replaces the `workspace:` and `catalog:` ranges with real versions. `--no-git-checks` is needed because pnpm only publishes from `main` or `master` by default.
4. Make `release.yml` its trusted publisher: `npm trust github @sgx4u/<name> --repo sgx4u/toolkit --file release.yml --env release --allow-publish`. The `--env release` value must match the GitHub environment name.
5. Confirm it: `npm trust list @sgx4u/<name>` shows the GitHub repository, `release.yml`, and the `release` environment.
6. Tag the published commit: `git tag -a "@sgx4u/<name>@1.1.0" -m "@sgx4u/<name>@1.1.0"`, then `git push origin "@sgx4u/<name>@1.1.0"`.
7. Create the GitHub release, with the changelog as its notes: `gh release create "@sgx4u/<name>@1.1.0" --verify-tag --title "@sgx4u/<name>@1.1.0" --notes-file packages/<name>/CHANGELOG.md`.
8. Add a changeset with a `patch` for the library, then promote `develop` to `production`. Several libraries can share this step.
9. Create the library's release branch at the published commit: `git push origin "@sgx4u/<name>@1.1.0^{}:refs/heads/release/<name>/v1"`. The links in the package README point at it. Do this after `production` exists, because the workflow run of a release branch reads it.
10. Merge the Version Packages pull request, which releases `1.1.1` through GitHub. It is the first version with provenance, because npm trusts a workflow only for a package that exists.

From then on the library is released through Changesets and `release.yml`, each publish waits for the owner's approval in the `release` environment, and the workflow moves the release branch to each new release.

<h3 id="keeping-beta-in-sync">Keeping beta in sync</h3>

Merge `develop` into `beta` with a merge commit after a security fix, and on a regular cadence:

```sh
git fetch origin
git checkout -b sync/develop-into-beta origin/beta
git merge origin/develop
```

Open a pull request into `beta` and merge it with a merge commit, never a squash. On a conflict, keep the `develop` side. A squash would drop `develop` from the ancestry of `beta`, and the next sync would replay the same commits.

What shipped for people using the libraries is in [CHANGELOG.md](./CHANGELOG.md). Each library keeps its own changelog beside its code, and the toolkit changelog links to it once the library is published.

Security fixes are in [SECURITY.md](./SECURITY.md).

<br />

<h2 id="repository">📁 Repository</h2>

```text
packages/<name>      published libraries
config/<name>        private tooling presets
turbo/generators     pnpm exec turbo gen package
scripts              repository checks
```

`layout:package` covers the libraries. The dependency rules are in [Runtimes](#runtimes).

<br />

<h2 id="contributing">🤝 Contributing</h2>

Contribution rules, the pull request checklist, and the package generator are in [CONTRIBUTING.md](./CONTRIBUTING.md). Where to ask is in [SUPPORT.md](./SUPPORT.md).

<br />

<h2 id="license">📄 License</h2>

[MIT](./LICENSE) © 2026 Subhajit Ghosh

The MIT license covers the code. Some packages contain data under the terms of its source, such as the Mozilla Public License 2.0 or CC BY 4.0; [Third-party notices](./THIRD_PARTY_NOTICES.md) lists them by package.
