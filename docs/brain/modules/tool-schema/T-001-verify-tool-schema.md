---
id: tool-schema/T-001
title: "Verify @sgx4u/tool-schema"
type: task
status: todo
depends_on: [verification/T-003]
links:
    - brain/modules/tool-schema/README.md
    - brain/modules/verification/README.md
    - project/tool-schema/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔍 Verify @sgx4u/tool-schema 🔍</h1>

<h3 align="center">Run the verification checklist on @sgx4u/tool-schema, fix what is wrong inside the package, and record the result.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/TOOL--SCHEMA-db2777?style=for-the-badge&labelColor=353535" alt="Module tool-schema" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Decide whether `@sgx4u/tool-schema` is good to go: run every check in the [verification checklist](../verification/README.md#checklist), fix what is wrong **inside this package**, and write down what you found. When this task is `done`, the package is verified and nobody reviews it again.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Run `pnpm verify:package tool-schema` (from [verification/T-001](../verification/T-001-verify-package-command.md)) and fix every failure.
    - Review the code, comments and docs by hand in the phases of [the checklist](../verification/README.md#checklist) that no script covers (V-2, V-3, V-12), in at most three passes ([D-003](../verification/README.md#d-003)).
    - Raise the coverage threshold to 100 and add the tests it needs.
    - Rename and retype what the baseline lists for this package (D-001, D-002) as ordinary visible changes ([Q-003](../verification/README.md#open-questions)).
    - Add this package's list to the options contract test (V-6) and run the large fuzz run with two seeds (V-8).
    - Known gaps found on 2026-12-10 by the static scan:
        - coverage threshold is lines 95, branches 90, functions 95, statements 95; it must be 100 on all four
        - 6 exported names with a capital-letter run (for example `checkOpenAIToolSchema`, `toOpenAITool`, `toOpenAIToolSchema`); see [D-001](../verification/README.md#d-001)
        - 23 `interface` declarations in `src`; see [D-002](../verification/README.md#d-002)
        - `createToolSchema` is exported but has no row in `FUNCTIONS.md`
- **Out:** new features, new exports beyond renames, other packages (an issue found there becomes its own task), publishing, a changeset, and edits to `.github/`. A fix that changes behaviour a caller can see goes in the pull request description under its own heading, and the Owner decides.

<br />

<h2 id="files">📁 Files</h2>

- `packages/tool-schema/**` (source, tests, `FUNCTIONS.md`, README, and `vitest.config.ts` for the threshold; the last is a protected file, which is allowed because the author is exempt, but name it in the pull request)
- `docs/brain/modules/tool-schema/` (this task, the module README), `docs/project/tool-schema/` when something a reader sees changes

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `pnpm verify:package tool-schema` passes from a fresh checkout (V-7, V-9, V-10, V-13).
- [ ] Coverage is 100% on lines, branches, functions and statements, and `vitest.config.ts` says 100 (now: lines 95, branches 90, functions 95, statements 95).
- [ ] The names and types check of [verification/T-002](../verification/T-002-static-rules-check.md) passes with an empty baseline for this package (V-5).
- [ ] Every export has a guide, a JSDoc block and a `FUNCTIONS.md` row that say the same thing, and the README matches the code (V-3, V-4).
- [ ] Every function that takes an options object rejects arrays, `null` and other non-objects with the shared error (V-6).
- [ ] The property tests pass at about 100 times the usual runs with the committed seed and with a fresh seed (V-8).
- [ ] The browser smoke loads every entry of the built package in headless Chrome and gets the right answers (V-11).
- [ ] Add the missing `createToolSchema` row to `FUNCTIONS.md`, and check that `rulesCheckedAt` still matches the providers' current rules.
- [ ] The review stopped by the stop rule: the last pass found nothing wrong, unsafe or against a written rule (V-14).
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README's **Verification status** and **Known gaps** rewritten
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The manual chapters in [`project/tool-schema`](../../../project/tool-schema/README.md) if a rename or behaviour change is visible to a reader
- [ ] Glossary, or a decision written as `proposed`, if this task found a rule worth keeping

<br />

<h2 id="progress">📈 Progress</h2>

Newest last. One line per meaningful step: date, what happened, and links.

- 2026-12-10 — Written from the checklist; not started.

<br />

<h2 id="handoff">🤝 Handoff</h2>

After the merge, run `pnpm verify:package tool-schema` once on `develop`. A failure there becomes a new task in this module, not an edit of this one. Anything you chose to leave unfixed ([D-003](../verification/README.md#d-003)) goes here with the reason.
