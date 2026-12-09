---
id: codemap/docs
type: module
code: [packages/codemap/src/docs/]
graph: [dir:packages/codemap/src/docs]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧾 Docs 🧾</h1>

<h3 align="center">Check the docs folder against the docs standard, and keep its generated blocks true.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/SUB--MODULE-16a34a?style=for-the-badge&labelColor=353535" alt="Sub-module" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

The second job of the package. `docs-check` validates the module layout of `docs/`, and `codemap tasks` writes the **Next up** list and the module task tables from the task files, so nobody types status by hand.

1. **Files and ids.** `codemap docs-check` validates file names, frontmatter, ids and statuses of the task files, the module READMEs, `brain/README.md` and `brain/product.md`, and the shape of decision sections and open questions.
2. **References and badges.** Every `depends_on`, `links` and `graph` entry points at something real, decisions that supersede each other agree, and the header and decision badges match the frontmatter and status lines.
3. **Generated blocks.** `codemap tasks` rewrites the **Next up** list in `brain/README.md` and the task table of every module README between their `BEGIN GENERATED` and `END GENERATED` markers, and nothing else.
4. **Generated blocks, lists and chapters, checked.** `docs-check` fails when a generated block is out of date, when a module is missing from its parent's list, or when the manual's chapters skip a number or are missing from the reading list.
5. **Links.** `docs-check` fails on a broken relative link or anchor in `docs/`.

**Out of scope:** fixing the templates repository (a follow-up pull request there), and any check that needs the network, such as open pull requests.
**Done when:** the toolkit's own `docs/` passes `docs-check`, and each behaviour has a test.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/docs/       find files, frontmatter, ids, references, generated blocks, links   docs/T-001 to docs/T-005
packages/codemap/test/fixtures/docs-ok/   a small valid docs folder in the module layout            docs/T-001, docs/T-003
packages/codemap/test/fixtures/docs-bad/  one broken docs folder, extended by each docs task        docs/T-001, docs/T-002, docs/T-004, docs/T-005
```

<br />

<h2 id="rules">📏 Rules</h2>

- `docs-check` never loads ts-morph or Cytoscape, so a docs-only repository gets a fast check ([D-001](#d-001)).
- Findings are printed as `path: message`; exit `0` clean, `1` findings, `2` bad call.
- `check` and `docs-check` never write files. `codemap tasks` is the only command that writes docs, and only between the generated-block markers (I-9).
- The generated blocks are never edited by hand and never kept by hand. Until [codemap/T-001](../T-001-dogfood-wiring.md) wires `pnpm codemap`, the blocks are refreshed by whoever runs `pnpm exec codemap tasks`, and a task's pull request says so when it leaves one stale.
- Invariants that apply here: I-9 → [product](../../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

<h3 id="d-001">🧾 D-001 · docs-check lives in the same package as codemap</h3>

<img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" /> proposed 2026-12-10, waiting for the Owner

**Context.** The permanent docs standard needs a checker: frontmatter and ids, references between tasks, modules and decisions, the generated task blocks, the module lists, the manual's reading list and relative links. The docs template already describes the docs check as the second command of `@sgx4u/codemap`. The checker also needs the code graph: a task's `graph` ids must exist in the facts and notes.

**Decision.** Ship the checker as `codemap docs-check` inside `@sgx4u/codemap`, reached in a project through the two pnpm scripts `codemap` and `codemap:ci` (see [codemap/cli/D-001](../cli/README.md#d-001)). It shares the config location, the YAML and frontmatter parsing and the graph ids with the code graph commands, and it loads neither ts-morph nor Cytoscape, so checking a docs-only folder stays fast. If it grows a different release rhythm, a later decision can split it into its own package.

**Options.**

- **The same package** — chosen. One install gives both commands, and the cross-check against graph ids needs the graph code anyway.
- **A separate `@sgx4u/docs-check` package** — rejected for now. A second package, config and release for a few thousand lines, with a dependency back on the first.
- **A script copied into each repository** — rejected. Copies drift, which is the problem the docs standard exists to prevent.
- **A Python or shell script like some earlier docs checks** — rejected. No Python (see [codemap/D-001](../README.md#d-001)), and shell does not run the same on Windows.

**Consequences.**

- The package has two audiences, and its README must explain both without mixing them.
- Both commands move on one version number.
- `docs-check` must lazy-load: [codemap/docs/T-001](T-001-frontmatter-and-ids.md) tests that it never imports ts-morph.

<br />

<h2 id="open-questions">❓ Open questions</h2>

None open right now.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                          | Task                                                             | Depends on                              | Status  |
| ----------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------- | ------- |
| [codemap/docs/T-001](./T-001-frontmatter-and-ids.md)        | `docs-check`: files, frontmatter and ids                         | codemap/cli/T-002                       | ⬜ todo |
| [codemap/docs/T-002](./T-002-references-and-badges.md)      | `docs-check`: references and header badges                       | codemap/docs/T-001, codemap/notes/T-001 | ⬜ todo |
| [codemap/docs/T-003](./T-003-task-blocks.md)                | `codemap tasks`: generated blocks                                | codemap/docs/T-001                      | ⬜ todo |
| [codemap/docs/T-004](./T-004-generated-blocks-and-lists.md) | `docs-check`: generated blocks, module lists and manual chapters | codemap/docs/T-002, codemap/docs/T-003  | ⬜ todo |
| [codemap/docs/T-005](./T-005-links.md)                      | `docs-check`: links                                              | codemap/docs/T-004                      | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [codemap](../README.md) · [brain](../../../README.md) · [product](../../../product.md)
- Manual: [`project/codemap/`](../../../../project/codemap/README.md), which stays empty until [codemap/T-003](../T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](../T-001-dogfood-wiring.md) creates `docs/graph/`
