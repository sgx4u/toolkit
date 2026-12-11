---
id: contrast
type: module
code: [packages/contrast/]
graph: [dir:packages/contrast]
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🎨 Contrast 🎨</h1>

<h3 align="center">WCAG 2.2 contrast ratios between two CSS colors.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
    <img src="https://img.shields.io/badge/VERIFIED-16a34a?style=for-the-badge&labelColor=353535" alt="Verified" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/contrast`](../../../project/contrast/README.md).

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

Callers learn whether two CSS colours are readable together by the WCAG 2.2 rules, and get the nearest colour that passes.

1. `parseColor` reads an sRGB CSS colour; `getRelativeLuminance` and `getContrastRatio` follow WCAG 2.2, and the ratio is never rounded (4.499 fails AA normal text).
2. `meetsWcagContrast` and `getWcagContrastLevel` check a pair against the AA and AAA thresholds for normal and large text.
3. `getNearestPassingColor` moves the foreground in OKLCH lightness until the pair passes.

**Out of scope:** APCA (its reference implementation is under a limited licence and it is not part of a published WCAG standard); colour spaces other than sRGB.
**Done when:** the checklist in [verification](../verification/README.md#checklist) passed on 2026-12-03, and the manual in [`project/contrast`](../../../project/contrast/README.md) matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/contrast/package.json      name @sgx4u/contrast, exports, scripts
packages/contrast/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/contrast/FUNCTIONS.md      one row per export, with a link to its guide
packages/contrast/README.md         what it is, install, usage and the full list of exports
packages/contrast/vitest.config.ts  tests and the coverage threshold
packages/contrast/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/contrast` — parsing, luminance and contrast, WCAG checks and the nearest passing colour.

Areas of the code, as they appear in the README: Parsing, Luminance and contrast, WCAG checks.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions that govern this package live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. One decision belongs to this package alone: [D-001](#d-001). Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<h3 id="d-001">⚖️ contrast/D-001 · A number past the JavaScript number range is not a color</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-12, accepted by the Owner: "accept contrast/D-001"

**Context.** `parseColor` clamps a component outside the sRGB range, but returns `undefined` for one that overflows to `Infinity`, such as `rgb(1e309, 0, 0)` or `hsl(1e309, 100%, 50%)`. Existing tests pin that. Chrome clamps both and shows red. The guides did not mention the difference.

**Decision.** Keep returning `undefined`, and say so in the README, the guide and the JSDoc. A hue that overflows when it is converted to degrees follows the same rule.

**Options.**

- **Return `undefined`** — chosen. No real stylesheet holds such a number, so it is more likely a bug in the caller.
- **Clamp as Chrome does** — rejected: it matches browsers exactly, but hides that bug and needs a chosen hue for an infinite angle, which CSS leaves to the implementation.

**Consequences.**

- The code already behaves this way, so nothing else changes. Tests pin it for `rgb()` channels and for hues.

<br />

<h2 id="verification">🔍 Verification status</h2>

✅ **Verified on 2026-12-03** ([#197](https://github.com/sgx4u/toolkit/pull/197), [#203](https://github.com/sgx4u/toolkit/pull/203)), by the Owner's seven review phases and the final gate on `develop`: 93 tests, 100% coverage. The full record is in [T-001](./T-001-verify-contrast.md). Do not review this package again from the start: the verification harness ([verification/T-003](../verification/T-003-behaviour-checks.md)) re-runs the checks that exist now, and a failure there opens a **new** task in this module.

**Second review pass, 2026-12-12** ([#258](https://github.com/sgx4u/toolkit/pull/258)). The Owner asked for a new review by the review manual. It found four wrong results in `parseColor` and a wrong function name in two error messages, all fixed with tests that fail on the old code: 104 tests, 100% coverage. The one design choice it raised is [D-001](#d-001).

Known gaps from the static scan of 2026-12-10: none found.

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (7 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                        |
| ---------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| 2026-11-30 | [#65](https://github.com/sgx4u/toolkit/pull/65)   | feat(contrast): add @sgx4u/contrast                                          |
| 2026-12-03 | [#157](https://github.com/sgx4u/toolkit/pull/157) | fix(contrast): second review pass (reject non-CSS whitespace)                |
| 2026-12-03 | [#158](https://github.com/sgx4u/toolkit/pull/158) | refactor(contrast): declare callers before the helpers they call (move-only) |
| 2026-12-03 | [#197](https://github.com/sgx4u/toolkit/pull/197) | Reject arrays as contrast options objects, and reorder helpers               |
| 2026-12-03 | [#203](https://github.com/sgx4u/toolkit/pull/203) | Write abbreviations as ordinary words in @sgx4u/contrast names               |
| 2026-12-11 | [#252](https://github.com/sgx4u/toolkit/pull/252) | Reject a CSS number that ends with a bare decimal point                      |
| 2026-12-12 | [#258](https://github.com/sgx4u/toolkit/pull/258) | fix(contrast): second review pass of @sgx4u/contrast                         |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                           | Task                   | Depends on | Status  |
| -------------------------------------------- | ---------------------- | ---------- | ------- |
| [contrast/T-001](./T-001-verify-contrast.md) | Verify @sgx4u/contrast | —          | ✅ done |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
