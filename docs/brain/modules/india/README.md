---
id: india
type: module
code: [packages/india/]
graph: [dir:packages/india]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🇮🇳 India 🇮🇳</h1>

<h3 align="center">Validates and parses Indian identifiers and formats.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
    <img src="https://img.shields.io/badge/VERIFIED-16a34a?style=for-the-badge&labelColor=353535" alt="Verified" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/india`](../../../project/india/README.md).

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

Callers check and parse Aadhaar, PAN, GSTIN, IFSC, UPI ID, PIN code and Indian mobile numbers, importing only the identifier they need.

1. Each check is a named export; checksums are verified where a public algorithm exists (Verhoeff for Aadhaar, the base-36 check character for GSTIN).
2. `parse*` functions return parts or `undefined`; `maskAadhaar` and `maskPan` hide the middle of an identifier.
3. `./schema` offers Standard Schema validators for forms.

**Out of scope:** Currency formatting and number-to-words (use `Intl.NumberFormat("en-IN")` and `@sgx4u/number/words/en-IN`); any online verification against government services.
**Done when:** the checklist in [verification](../verification/README.md#checklist) passed on 2026-12-03, and the manual in [`project/india`](../../../project/india/README.md) matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/india/package.json      name @sgx4u/india, exports, scripts
packages/india/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/india/FUNCTIONS.md      one row per export, with a link to its guide
packages/india/README.md         what it is, install, usage and the full list of exports
packages/india/vitest.config.ts  tests and the coverage threshold
packages/india/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/india` — the checks, parsers and maskers.
- `@sgx4u/india/schema` — Standard Schema validators for each identifier.

Areas of the code, as they appear in the README: Checks and parsing, Schemas.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ `@sgx4u/redact` depends on this package. Run their tests as well when a function here changes.
- Reuses `@sgx4u/string` rather than copying its code (V-12 in the [checklist](../verification/README.md#checklist)).
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

✅ **Verified on 2026-12-03** ([#202](https://github.com/sgx4u/toolkit/pull/202)), by the Owner's seven review phases and the final gate on `develop`: 155 tests, 100% coverage. The full record is in [T-001](./T-001-verify-india.md). Do not review this package again from the start: the verification harness ([verification/T-003](../verification/T-003-behaviour-checks.md)) re-runs the checks that exist now, and a failure there opens a **new** task in this module.

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 95, branches 90, functions 95, statements 95; it must be 100 on all four
- 1 `interface` declaration in `src`; see [D-002](../verification/README.md#d-002)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (3 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                       |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------- |
| 2026-11-30 | [#62](https://github.com/sgx4u/toolkit/pull/62)   | feat(india): add @sgx4u/india                               |
| 2026-12-03 | [#163](https://github.com/sgx4u/toolkit/pull/163) | fix(india): match PAN, GSTIN and IFSC letters as ASCII only |
| 2026-12-03 | [#202](https://github.com/sgx4u/toolkit/pull/202) | Write abbreviations as ordinary words in @sgx4u/india names |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                     | Task                | Depends on | Status  |
| -------------------------------------- | ------------------- | ---------- | ------- |
| [india/T-001](./T-001-verify-india.md) | Verify @sgx4u/india | —          | ✅ done |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
