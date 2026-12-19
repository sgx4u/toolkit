---
id: product
type: product
updated: 2026-12-18
---

<div align="center">
<h1 align="center">🧩 Product 🧩</h1>

<h3 align="center">The product in one place: what it is, the rules that must hold, the main flows, and the repo-wide decisions and questions.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/PRODUCT-2563eb?style=for-the-badge&labelColor=353535" alt="Product" />
    <img src="https://img.shields.io/badge/MUST_HOLD-dc2626?style=for-the-badge&labelColor=353535" alt="Must hold" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** the one file an agent reads after [`README.md`](./README.md). Add an invariant when an accepted decision creates a hard rule; never delete one without a decision that supersedes it, and never reuse an id. A decision or question that affects only one module lives in that module's README.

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

The toolkit is the `@sgx4u` monorepo of small, typed TypeScript packages that Subhajit publishes to npm and uses across his projects. Every library under `packages/` is a module of these docs, with a manual in `project/<pkg>/`; the private presets under `config/` are tooling and are described in the repository chapters. The [`verification`](./modules/verification/README.md) module says what "verified" means for a package. Install steps and function lists live in each package's README and in [CONTRIBUTING.md](../../CONTRIBUTING.md).

The human version of this story is the [manual](../project/README.md). The words used here are in the [glossary](../glossary.md).

<br />

<h2 id="facts-at-a-glance">📦 Facts at a glance</h2>

```text
name        sgx4u toolkit: typed TypeScript packages for npm, a pnpm workspace
stack       Node · TypeScript strict, ESM · pnpm + Turborepo · Vitest · tsdown · Prettier · ESLint · lefthook
layout      libraries under packages/<pkg>, private tooling presets under config/<name>, one docs/ for the repo
modules     array · verification             → README.md#modules
branches    develop (default, PR only) → beta and production · work on task/<module path with - for />-T-nnn
commands    pnpm check (what CI runs) · pnpm tasks (task board) · full list in AGENTS.md
```

<br />

<h2 id="invariants">🛡️ Invariants</h2>

Rules no change may break. Each links the decision or module that owns it.

- **I-1** Only the Owner accepts a decision, answers a question or cancels a task. An agent writes a new decision `proposed`, or `accepted` only when the Owner already agreed to it in the conversation, with the date and a short quote of the Owner's words. → [Brain rules](./README.md#who-decides)
- **I-2** The package follows the toolkit's rules: `turbo boundaries` passes, only the Owner publishes, a change a caller of a released library can notice carries a changeset, and ranges are `workspace:` and `catalog:`. → [CONTRIBUTING](../../CONTRIBUTING.md)
- **I-3** No doc holds a secret or anything sensitive; every doc is safe to make public. → [Public-safe docs](../GUIDE.md#public-safe-docs)
- **I-4** Every published tarball carries the root `LICENSE`, packed by pnpm; no package keeps its own copy. → [D-001](#d-001)

<br />

<h2 id="main-flows">🌊 Main flows</h2>

```text
agent loop   edit code and the task file → pnpm tasks → pnpm check → pull request
ci           lint (with pnpm tasks --check), typecheck, test, then the package checks and the pack check
docs         task files → pnpm tasks → Next up list and module task tables between the markers → pnpm tasks --check proves they are current
```

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Repo-wide decisions. A decision only one module cares about lives in that module's README. Only the Owner accepts a decision; one the Owner already agreed to is written `accepted`, with the date and a short quote.

<h3 id="d-001">⚖️ D-001 · Every tarball carries the root `LICENSE`, packed by pnpm</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "Remove it"

**Source.** The Owner chose "Remove it" when asked whether each package should copy the root licence at pack time: pnpm packs it, and the check stays.

**Context.** The toolkit keeps one `LICENSE`, at the repository root. When a workspace package has no `LICENSE` of its own, `pnpm pack` and `pnpm publish` put the root one in its tarball, byte for byte, with no lifecycle script. Every publish path of this repository packs with pnpm: the release workflow, the beta snapshots and the `pkg-pr-new` previews.

**Decision.** No package keeps or copies a `LICENSE`; pnpm packs the root one. `scripts/check-pack.mjs` fails a tarball that has no `LICENSE`.

**Options.**

- **Let pnpm pack the root file** — chosen. One licence file, no script, and a check that every tarball has it.
- **Copy it in a `prepack` script** — rejected: it repeats what pnpm already does, and adds a script and a git-ignored file to every package.
- **A committed copy in every package** — rejected: duplicate files to keep in step.

**Consequences.**

- A package must be packed with pnpm from the workspace; `npm pack` inside a package folder would leave the licence out, and the pack check would fail.
- Package READMEs link to the root `LICENSE` by its GitHub URL, `https://github.com/sgx4u/toolkit/blob/develop/LICENSE`, because a `../../` link leaves the package folder and has nothing to point at in an unpacked tarball.

<br />

<h2 id="open-questions">❓ Open questions</h2>

Repo-wide choices only the Owner can make, each with the default applied meanwhile. Agents never decide a product question: add it here or in the module README with the next `Q-` id, apply the safest default, say so in the pull request, and keep going.

None open right now.
