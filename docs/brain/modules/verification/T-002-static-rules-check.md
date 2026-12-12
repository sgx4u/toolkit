---
id: verification/T-002
title: "Check the written rules by script: layout, names, docs rows"
type: task
status: done
depends_on: [verification/T-001]
links:
    - brain/modules/verification/README.md
graph: []
branch: task/verification-T-002
pr: https://github.com/sgx4u/toolkit/pull/267
created: 2026-12-10
updated: 2026-12-12
---

<div align="center">
<h1 align="center">📐 Check the written rules by script: layout, names, docs rows 📐</h1>

<h3 align="center">The written rules run as a check, with a baseline of the gaps that exist today.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/VERIFICATION-db2777?style=for-the-badge&labelColor=353535" alt="Module verification" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[verification Goal](./README.md#goal) 2. The layout, naming, type and docs rules are in the skills and the guide, and only reviewers enforce them. Make a script enforce what a script can.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `scripts/check-package-rules.mjs` that reads each package's `src` and reports: a function folder that lacks `.ts`, `.type.ts`, `.test.ts` or `.md`; an `index.ts` that holds more than re-exports; a relative import without a `.js` ending; an exported name with a capital-letter run (D-001); an `interface` declaration without a comment saying why (D-002); an export with no row in `FUNCTIONS.md` or no guide file; an export with no JSDoc block.
    - `scripts/verify-baseline.json`: today's findings per package (87 names, 64 `interface` declarations and `createToolSchema`, as of 2026-12-10). The check fails on anything **not** in the baseline and on a baseline entry that no longer exists, so the baseline only shrinks.
    - `verify:package` (T-001) calls it, and the root `pnpm check` runs it.
    - Tests with fixture packages for each rule, in both a failing and a passing form.
    - The size-budget location: every published package, and the private `sanitize` package, which has a budget, keeps it in a `size-limit.config.js` in its root, and its `check:package` and `size` scripts read that file with `--config ./size-limit.config.js`. The private `internal` package and the config presets have no budget.
- **Out:** Top-down declaration order ([Q-001](./README.md#open-questions)), JSDoc content, and fixing any baseline entry (each package's verify task does that).

<br />

<h2 id="files">📁 Files</h2>

Protected paths are marked. The author is exempt from the check, and the pull request names each one.

- `scripts/check-package-rules.mjs`, `scripts/check-package-rules.test.mjs`, `scripts/verify-baseline.json` (protected)
- `package.json` — the `lint:repo` script, which `check` and CI run (protected)
- `scripts/verify-package.mjs`, `scripts/verify-package.test.mjs` — the report lines (protected)
- `AGENTS.md` — the Commands table (protected)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] On the unchanged repository the check passes, and the baseline lists exactly the findings of the scan on 2026-12-10 (the six verified packages' leftovers included).
- [✔] Adding a capital-run name, an `interface`, a missing guide or a missing `FUNCTIONS.md` row to a package fails the check with the file and line.
- [✔] Removing a fixed entry from the code without removing it from the baseline also fails, so the baseline cannot go stale.
- [✔] `pnpm check` runs it, and `pnpm verify:package <name>` reports V-1, V-4 and V-5 from it.
- [✔] The check fails when a package that has a size budget lacks `size-limit.config.js`, or declares the budget anywhere else (a `"size-limit"` field in `package.json`, or `.size-limit.json` and the other files size-limit finds on its own), or runs `size-limit` without `--config ./size-limit.config.js`.
- [✔] The existing lint, tests and build still pass, and no package's runtime code or public API changed.
- [✔] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README's **What is automated** list moved from missing to automated
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [✔] AGENTS.md **Commands** table gets the new command, if one was added

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Written from the checklist; not started.
- 2026-12-12 — Added the check, its tests and the baseline. It passes on the unchanged packages with 220 known findings in 11 packages:

| Package         | Layout | Guide | Row | Function and value names | Type names | `interface` |
| --------------- | ------ | ----- | --- | ------------------------ | ---------- | ----------- |
| `codemap`       | 13     | 1     | 1   | 0                        | 0          | 0           |
| `india`         | 8      | 0     | 0   | 0                        | 0          | 7           |
| `llm-json`      | 1      | 0     | 0   | 0                        | 0          | 7           |
| `number`        | 0      | 0     | 0   | 2                        | 1          | 0           |
| `object`        | 2      | 0     | 0   | 15                       | 12         | 0           |
| `redact`        | 2      | 0     | 0   | 0                        | 0          | 0           |
| `retry`         | 0      | 0     | 0   | 1                        | 1          | 0           |
| `sanitize`      | 0      | 1     | 0   | 1                        | 0          | 6           |
| `string`        | 0      | 0     | 0   | 45                       | 22         | 0           |
| `tool-schema`   | 10     | 1     | 1   | 6                        | 12         | 27          |
| `unicode-guard` | 0      | 0     | 0   | 0                        | 0          | 14          |

<br />

<h2 id="handoff">🤝 Handoff</h2>

The first acceptance box stays open on purpose. The baseline holds the findings of 2026-12-12, not the list of 2026-12-10:

- `date-time` and `chunk` were fixed in between, so they have no entry.
- The 70 function and value names match the earlier scan exactly. The 48 type names are new in the list, because D-001 covers types too.
- `interface` counts are higher where one is nested in a namespace (`india`, `llm-json`, `tool-schema`).
- Layout was not part of the earlier scan.

How the script reads the rules where they leave room:

- `<name>.type.ts` is required only when `<name>.ts` itself exports a type, as `CONTRIBUTING.md` says. A folder that only groups files, such as `utils`, needs no file of its own name.
- A guide and a row are required for exported values, not for types. A guide named after the folder counts for every function in it, and a heading in `FUNCTIONS.md` counts as a row.
- One documented overload is enough for the JSDoc rule.
- An `interface` passes when a comment above it, or above its namespace, uses the words "interface" and "because".

A verify task that fixes a finding removes its line from `scripts/verify-baseline.json` in the same pull request. The check fails until it does.

Whether the six verified packages' leftover `interface` declarations are exceptions is for the Owner ([D-002](./README.md#d-002) allows an exception that has a written reason).
