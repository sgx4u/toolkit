---
id: boolean/T-002
title: "Review @sgx4u/boolean against the Review Manual"
type: task
status: done
depends_on: [boolean/T-001]
links:
    - brain/modules/boolean/README.md
    - brain/modules/boolean/T-001-verify-boolean.md
graph: []
branch: task/boolean-T-002
pr: null
created: 2026-12-12
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🔎 Review @sgx4u/boolean 🔎</h1>

<h3 align="center">A review the Owner asked for on 2026-12-12: two defects fixed, three design answers applied.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/BOOLEAN-db2777?style=for-the-badge&labelColor=353535" alt="Module boolean" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Review `packages/boolean` on `develop` again, at the Owner's request, and fix only what has a concrete benefit. The package is not published, so a fix replaces the old behaviour outright.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** `packages/boolean` and this module's docs.
- **Out:** other packages, and the generated task tables (there is no `pnpm codemap` script yet).

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

- [✔] `createBoolean({ locale: null })` throws `TypeError` naming `config.locale`, like every other `null` option. Only `undefined` takes the default `"en"`.
- [✔] A custom word whose English fold is an English token of the other side throws `RangeError`, such as `truthyWords: ["DISABLED"]` with `locale: "tr"`. Before, it was silently shadowed by `disabled`.
- [✔] The overlap `RangeError` names the custom list being added and the word as the caller wrote it, such as `expected "falsyWords" not to contain a truthy word, but received "da".`
- [✔] The `none` and `nor` JSDoc say they return the same result, as `not` and `toggle` do.
- [✔] Every built-in locale builds under every `caseSensitive` and `trim` setting, so a built-in word never triggers the overlap error.
- [✔] Package lint, typecheck, tests (174, 100% coverage), build, `publint`, `attw` and size limits pass, with no budget raised.

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-12 — Baseline on `develop` (094b5c2): lint, typecheck, 171 tests at 100% coverage, build and package checks green.
- 2026-12-12 — Design questions sent to the Owner in one batch. Answers: throw on a cross-fold clash, name the list in the overlap error, keep both `none` and `nor` and document it.
- 2026-12-12 — Fixes, tests and docs applied. Hostile-input sweep and 1,722 format-then-parse round trips over every locale, style and capitalization found nothing more.
- 2026-12-12 — Independent review of the whole diff on Sonnet 5.5 found one Must fix: a same-side duplicate such as `["dısabled", "DISABLED"]` under `tr` skipped the new clash check. Fixed by checking the clash before the duplicate skip, with a test. Its 200,000-case seeded fuzz against a reference parser then reported no disagreement, and its re-review of the follow-up found nothing.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Three size entries are now within 1% of their budget: `parseBoolean` 2.53 of 2.55 kB, `createBoolean` 4.26 of 4.28 kB and the root 4.49 of 4.53 kB. The next change to parsing needs room found elsewhere first.

Left as they are on purpose: `lenient` with `wordListMode: "replace"` still maps `"mo"` to `false` even when `truthyWords` holds `"no"`, and a caller's throwing getter or Proxy trap on an options object propagates the caller's own error.
