---
id: sanitize
type: module
code: [packages/sanitize/]
graph: [dir:packages/sanitize]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧼 Sanitize 🧼</h1>

<h3 align="center">Removes everything but an allowlist from untrusted HTML, without a DOM.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Private (not published). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/sanitize`](../../../project/sanitize/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Verification status](#verification)
- [History](#history)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers turn untrusted HTML into safe HTML on any runtime (Workers, Deno, Bun, Node, browsers) with a strict allowlist and no DOM.

1. `sanitizeHTML` parses with `@sgx4u/string/html-parser` and writes the output from the parsed tree, so the input is never echoed; the output sanitises to itself.
2. The default policy keeps a small set of typographic and structural elements and no `class`, `id`, `style`, `on*` or `data-*`; unknown elements are dropped with their subtree unless listed in `replaceWithChildrenElements`.
3. Dangerous elements (`script`, `style`, `iframe`, `object`, `embed`, `svg`, `math` and others) are always removed; URL attributes are checked against `allowedURLSchemes`; `id` and `name` get a `user-content-` prefix by default; NUL and lone surrogates become U+FFFD.
4. `createSanitizer(config)` accepts config names that follow the native Sanitizer API.

**Out of scope:** Publishing: the package is private until an audit says otherwise.
**Done when:** [T-001](./T-001-verify-sanitize.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/sanitize`](../../../project/sanitize/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/sanitize/package.json      name @sgx4u/sanitize, exports, scripts
packages/sanitize/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/sanitize/FUNCTIONS.md      one row per export, with a link to its guide
packages/sanitize/README.md         what it is, install, usage and the full list of exports
packages/sanitize/vitest.config.ts  tests and the coverage threshold
packages/sanitize/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/sanitize` — `sanitizeHTML`, `createSanitizer`, `defaultSanitizerConfig`.

Areas of the code, as they appear in the README: Default policy, Configuration, Limits.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ Not published and not yet audited. Do not remove `"private": true` before the audit named in [T-001](./T-001-verify-sanitize.md) passes and the Owner agrees.
- Reuses `@sgx4u/string` rather than copying its code (V-12 in the [checklist](../verification/README.md#checklist)).
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-sanitize.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 95, branches 90, functions 95, statements 95; it must be 100 on all four
- 1 exported name with a capital-letter run (for example `sanitizeHTML`); see [D-001](../verification/README.md#d-001)
- 6 `interface` declarations in `src`; see [D-002](../verification/README.md#d-002)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (15 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                               |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 2026-12-02 | [#119](https://github.com/sgx4u/toolkit/pull/119) | chore(sanitize): scaffold @sgx4u/sanitize as a private package                      |
| 2026-12-02 | [#121](https://github.com/sgx4u/toolkit/pull/121) | feat(sanitize): sanitize HTML with the default allowlist                            |
| 2026-12-02 | [#122](https://github.com/sgx4u/toolkit/pull/122) | feat(sanitize): honour createSanitizer config                                       |
| 2026-12-02 | [#123](https://github.com/sgx4u/toolkit/pull/123) | fix(sanitize): bound the unwrap re-parse passes                                     |
| 2026-12-02 | [#124](https://github.com/sgx4u/toolkit/pull/124) | test(sanitize): XSS vectors and property fuzzing                                    |
| 2026-12-02 | [#125](https://github.com/sgx4u/toolkit/pull/125) | fix(sanitize): split srcset on commas before checking schemes                       |
| 2026-12-02 | [#126](https://github.com/sgx4u/toolkit/pull/126) | fix(sanitize): harden URL attributes, always-removed elements, and target rel       |
| 2026-12-02 | [#127](https://github.com/sgx4u/toolkit/pull/127) | fix(sanitize): prefix id and name with user-content- by default                     |
| 2026-12-02 | [#128](https://github.com/sgx4u/toolkit/pull/128) | fix(sanitize): map NUL and lone surrogates to U+FFFD                                |
| 2026-12-02 | [#129](https://github.com/sgx4u/toolkit/pull/129) | fix(sanitize): harden idPrefix, config reads, denylist, and fragments               |
| 2026-12-02 | [#130](https://github.com/sgx4u/toolkit/pull/130) | test(sanitize): check sanitized output against parse5                               |
| 2026-12-02 | [#133](https://github.com/sgx4u/toolkit/pull/133) | test(sanitize): keep unwrap property tests under the CI timeout                     |
| 2026-12-03 | [#170](https://github.com/sgx4u/toolkit/pull/170) | fix(sanitize): second review pass, config contracts and cleanup                     |
| 2026-12-03 | [#171](https://github.com/sgx4u/toolkit/pull/171) | refactor(sanitize): move-only reorder of xss-safety.test-data.ts                    |
| 2026-12-03 | [#185](https://github.com/sgx4u/toolkit/pull/185) | refactor(sanitize): define helpers after their callers in serialize-sanitized-nodes |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                           | Task                   | Depends on         | Status  |
| -------------------------------------------- | ---------------------- | ------------------ | ------- |
| [sanitize/T-001](./T-001-verify-sanitize.md) | Verify @sgx4u/sanitize | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
