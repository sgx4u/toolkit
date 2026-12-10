---
id: product
type: product
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧩 Product 🧩</h1>

<h3 align="center">The product in one place: what it is, who it is for, the rules that must hold, the main flows, and the repo-wide decisions and questions.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/PRODUCT-2563eb?style=for-the-badge&labelColor=353535" alt="Product" />
    <img src="https://img.shields.io/badge/MUST_HOLD-dc2626?style=for-the-badge&labelColor=353535" alt="Must hold" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** the one file an agent reads after [`README.md`](./README.md). Rewrite **What it is** once. Add an invariant when an accepted decision creates a hard rule; never delete one without a decision that supersedes it, and never reuse an id. Decisions and questions that affect only one module live in that module's README.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [What it is](#what-it-is)
- [Facts at a glance](#facts-at-a-glance)
- [Invariants](#invariants)
- [Main flows](#main-flows)
- [Decisions](#decisions)
- [Open questions](#open-questions)

<br />

<h2 id="what-it-is">🎯 What it is</h2>

The toolkit is the `@sgx4u` monorepo of small, typed TypeScript packages that Subhajit publishes to npm and uses across his projects. Every package is a module of these docs, with a module page, a verification task and a manual in `project/<pkg>/`. The [`verification`](./modules/verification/README.md) module holds the one checklist that says a package is good to go. The package READMEs and [CONTRIBUTING.md](../../CONTRIBUTING.md) still hold the install steps and the full function lists.

`@sgx4u/codemap` turns a repository into a drill-down graph and keeps it honest in CI. It reads the TypeScript sources into facts, asks agents to write a short note for every node that needs one, fails CI when a note is missing, stale or orphaned, draws the result as one HTML file, and checks the docs folder against the docs standard. Its behaviours are the Goals of [`codemap`](./modules/codemap/README.md#goal) and of its sub-modules: [`cli`](./modules/codemap/cli/README.md), [`extract`](./modules/codemap/extract/README.md), [`notes`](./modules/codemap/notes/README.md), [`graph`](./modules/codemap/graph/README.md), [`viewer`](./modules/codemap/viewer/README.md) and [`docs`](./modules/codemap/docs/README.md).

The human version of this story is the [manual](../project/README.md). The words used here are defined in the [glossary](../glossary.md).

<br />

<h2 id="facts-at-a-glance">📦 Facts at a glance</h2>

```text
name        sgx4u toolkit: typed TypeScript packages for npm, a pnpm workspace under packages/
stack       Node · TypeScript strict, ESM · pnpm + Turborepo · Vitest · tsdown · Prettier · ESLint · lefthook
layout      each package under packages/<pkg>; docs/ is the one docs folder for the whole repo
modules     codemap (cli · extract · notes · graph · viewer · docs) · verification · one per package   → README.md#modules
branches    develop (default, PR only) → beta and production · work on task/<module path with - for />-T-nnn
commands    pnpm check (CI checks) · pnpm codemap and pnpm codemap:ci (from codemap/T-001) · full list in AGENTS.md
map         one docs/graph/ per repo, created by codemap/T-001 (D-001)
```

<br />

<h2 id="invariants">🛡️ Invariants</h2>

Rules no change may break. Each links the decision or module that owns it.

- **I-1** No Python in the codemap toolchain, in CI or in any output. → [codemap D-001](./modules/codemap/README.md#d-001)
- **I-2** Facts, notes, `graph.json` and the page never contain source code: only names, type text, hashes and one-line sentences. → [codemap/notes D-001](./modules/codemap/notes/README.md#d-001)
- **I-3** `facts/` and `view/` are generated. Only `update` and `build` write them, and nobody edits them by hand. → [codemap/notes D-001](./modules/codemap/notes/README.md#d-001)
- **I-4** Output is deterministic: sorted keys, no timestamps, no absolute paths, the same bytes on Windows and Linux. → [codemap/extract D-001](./modules/codemap/extract/README.md#d-001)
- **I-5** `update` never deletes or overwrites a note's text. Only `ack` writes `reviewed`, and only for edited entries or ids it is given. → [codemap/notes D-001](./modules/codemap/notes/README.md#d-001)
- **I-6** The page makes no network request and loads nothing from outside its own file. → [codemap/viewer D-001](./modules/codemap/viewer/README.md#d-001)
- **I-7** ts-morph is pinned to an exact version. → [codemap/extract D-001](./modules/codemap/extract/README.md#d-001)
- **I-8** Node ids are repository-relative with `/` on every operating system. → [D-001](#d-001)
- **I-9** `check` and `docs-check` never write files. `codemap tasks` is the one command that writes docs, and only between the generated-block markers. → [codemap/notes D-001](./modules/codemap/notes/README.md#d-001), [codemap/docs D-001](./modules/codemap/docs/README.md#d-001)
- **I-10** The tool never calls a language model and never writes prose itself. → [codemap/notes D-001](./modules/codemap/notes/README.md#d-001)
- **I-11** Agents write decisions only as `proposed`; only the Owner accepts a decision, answers a question or cancels a task. → [Brain rules](./README.md#who-decides)
- **I-12** The package follows the toolkit's rules: runtime `node`, `turbo boundaries`, no publish, no changeset until the Owner says, and `workspace:` and `catalog:` ranges. → [CONTRIBUTING](../../CONTRIBUTING.md)
- **I-13** No doc holds a secret or anything sensitive; every doc is safe to make public. → [Public-safe docs](../GUIDE.md#public-safe-docs)

<br />

<h2 id="main-flows">🌊 Main flows</h2>

Terse on purpose; the story with pictures goes in the manual once it is written.

```text
agent loop   edit code → pnpm codemap (update → ack → tasks → build → check → docs-check) → write or fix the listed notes → rerun until green
ci           pnpm codemap:ci (check --strict → docs-check → build --check), read-only, fails on drift, stale notes, a stale view or a docs failure
docs         task files → codemap tasks → Next up list and module task tables between the markers → docs-check proves they are current
view         facts + notes → graph.json with stored positions → one index.html that opens from disk and makes no network request
```

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Repo-wide decisions. A decision only one module cares about lives in that module's README. A decision the Owner already agreed to is written `accepted`, with the date and a short quote of the Owner's words; only an undecided choice is written `proposed`. Only the Owner accepts it.

<h3 id="d-001">🗺️ D-001 · One map per repo, with notes required for exports, routes, components, files and folders</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-10, accepted by the Owner

**Context.** R&D left two questions open: one map per package or per repository, and whether every function needs a note or only the public surface. The Owner agreed to the defaults below on 2026-12-10, and this record waits for formal acceptance.

**Decision.** A repository has one `docs/graph/` and one map. In a monorepo the top layer shows each package as a `pkg:` node; a repository with a single package skips that layer and opens on its folders. A note is required for every exported declaration, every route, every component and page, every file and every folder. Internal helpers, constants and types that are not exported are optional. The required kinds are set in `require.summary` in the config, so a repository can raise or lower the bar.

Node ids are repository-relative paths with `/` on every operating system, so a file move is a rename.

**Options.**

- **One map per repository** — chosen. Edges between packages stay visible, and there is one viewer to open.
- **One map per package** — rejected. Cross-package edges disappear and every package needs its own page.
- **A note for every function** — rejected. Busywork, and a flood of stale warnings on private helpers.
- **Notes for files and folders only** — rejected. The Owner wants inputs, outputs and rules at function level.

**Consequences.**

- Large monorepos rely on layer folding and on well-chosen `include` globs.
- Required notes grow with the public surface, not with every helper.
- Changing the required kinds later changes what `check` demands but does not touch existing notes.

<br />

<h2 id="open-questions">❓ Open questions</h2>

Repo-wide choices only the Owner can make, each with the default applied meanwhile. Agents never decide a product question: add it here or in the module README with the next `Q-` id, apply the safest default, say so in the pull request, and keep going.

None open right now. The five questions raised while planning `codemap` were answered by the Owner on 2026-12-10; each sits in the README of the module it affects, starting with [`codemap` Q-001](./modules/codemap/README.md#open-questions).
