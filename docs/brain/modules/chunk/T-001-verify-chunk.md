---
id: chunk/T-001
title: "Verify @sgx4u/chunk"
type: task
status: todo
depends_on: [verification/T-003]
links:
    - brain/modules/chunk/README.md
    - brain/modules/verification/README.md
    - project/chunk/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-11
---

<div align="center">
<h1 align="center">🔍 Verify @sgx4u/chunk 🔍</h1>

<h3 align="center">Run the verification checklist on @sgx4u/chunk, fix what is wrong inside the package, and record the result.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CHUNK-db2777?style=for-the-badge&labelColor=353535" alt="Module chunk" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Decide whether `@sgx4u/chunk` is good to go: run every check in the [verification checklist](../verification/README.md#checklist), fix what is wrong **inside this package**, and write down what you found. When this task is `done`, the package is verified and nobody reviews it again.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Run `pnpm verify:package chunk` (from [verification/T-001](../verification/T-001-verify-package-command.md)) and fix every failure.
    - Review the code, comments and docs by hand in the phases of [the checklist](../verification/README.md#checklist) that no script covers (V-2, V-3, V-12), in at most three passes ([D-003](../verification/README.md#d-003)).
    - Raise the coverage threshold to 100 and add the tests it needs.
    - Rename what the baseline still lists (D-001) as ordinary visible changes ([Q-003](../verification/README.md#open-questions)). The 19 `interface` declarations are already `type` aliases (D-002).
    - Add this package's list to the options contract test (V-6) and run the large fuzz run with two seeds (V-8).
    - Known gaps that remain:
        - coverage threshold is lines 100, branches 98, functions 100, statements 99; it must be 100 on all four
        - the uncovered branches are defensive checks normal documents do not reach
- **Out:** new features, new exports beyond renames, other packages (an issue found there becomes its own task), publishing, a changeset, and edits to `.github/`. A fix that changes behaviour a caller can see goes in the pull request description under its own heading, and the Owner decides.

<br />

<h2 id="files">📁 Files</h2>

- `packages/chunk/**` (source, tests, `FUNCTIONS.md`, README, and `vitest.config.ts` for the threshold; the last is a protected file, which is allowed because the author is exempt, but name it in the pull request)
- `docs/brain/modules/chunk/` (this task, the module README), `docs/project/chunk/` when something a reader sees changes

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `pnpm verify:package chunk` passes from a fresh checkout (V-7, V-9, V-10, V-13).
- [ ] Coverage is 100% on lines, branches, functions and statements, and `vitest.config.ts` says 100 (now: lines 100, branches 98, functions 100, statements 99).
- [ ] The names and types check of [verification/T-002](../verification/T-002-static-rules-check.md) passes with an empty baseline for this package (V-5).
- [ ] Every export has a guide, a JSDoc block and a `FUNCTIONS.md` row that say the same thing, and the README matches the code (V-3, V-4).
- [ ] Every function that takes an options object rejects arrays, `null` and other non-objects with the shared error (V-6).
- [ ] The property tests pass at about 100 times the usual runs with the committed seed and with a fresh seed (V-8).
- [ ] The browser smoke loads every entry of the built package in headless Chrome and gets the right answers (V-11).
- [ ] `@sgx4u/to-markdown` imports `truncateMarkdownToTokens`; its tests still pass.
- [ ] The review stopped by the stop rule: the last pass found nothing wrong, unsafe or against a written rule (V-14).
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README's **Verification status** and **Known gaps** rewritten
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The manual chapters in [`project/chunk`](../../../project/chunk/README.md) if a rename or behaviour change is visible to a reader
- [ ] Glossary, or a decision written as `proposed`, if this task found a rule worth keeping

<br />

<h2 id="progress">📈 Progress</h2>

Newest last. One line per meaningful step: date, what happened, and links.

- 2026-12-10 — Written from the checklist; not started.

<br />

<h2 id="handoff">🤝 Handoff</h2>

After the merge, run `pnpm verify:package chunk` once on `develop`. A failure there becomes a new task in this module, not an edit of this one. Anything you chose to leave unfixed ([D-003](../verification/README.md#d-003)) goes here with the reason.
