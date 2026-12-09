<div align="center">
    <a href="README.md">
        <img src="../logo.svg" width="75" alt="Project Docs" />
    </a>

<h1 align="center">🌿 Toolkit Docs 🌿</h1>

<h3 align="center">The permanent docs of the toolkit, with one folder per package. Today only the codemap work lives here.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-2563eb?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/2ND_BRAIN-16a34a?style=for-the-badge&labelColor=353535" alt="2nd Brain" />
    <img src="https://img.shields.io/badge/CODE_GRAPH-ea580c?style=for-the-badge&labelColor=353535" alt="Code Graph" />
</p>
</div>

<br />

> [!IMPORTANT]
> **Scope.** This folder follows the permanent docs standard from the [templates repository](https://github.com/sgx4u/templates/tree/develop/docs), in the monorepo layout the Owner chose on 2026-12-10: one root `docs/`, with repo-wide parts at the root and one folder per package under `packages/`. Today only the `@sgx4u/codemap` work ([CM-P-001](packages/codemap/plans/001-codemap-package.md)) lives here. The rest of the toolkit is still documented in the package READMEs and [CONTRIBUTING.md](../CONTRIBUTING.md); moving it into this layout is a later plan. There is no `project/` manual and no `graph/` folder yet: the first belongs to that later migration, the second is created by the codemap tool itself in [CM-T-027](packages/codemap/tasks/027-dogfood-wiring.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Where to start](#where-to-start)
- [Folders](#folders)
- [How the parts fit together](#how-the-parts-fit-together)
- [Checks](#checks)
- [Structure](#structure)

<br />

<h2 id="where-to-start">🚪 Where to start</h2>

- 🧑‍💻 **You are the Owner** and want to review the proposal: open the [codemap docs](packages/codemap/README.md), read [the plan](packages/codemap/plans/001-codemap-package.md), then the [codemap decisions](packages/codemap/decisions/README.md) and the repo-wide [decisions](decisions/README.md), and skim the [task board](packages/codemap/tasks/README.md). Agree the plan and accept the decisions to unblock the first task. The five [open questions](brain/open-questions.md#answered) were answered on 2026-12-10; each default was accepted.
- 🤖 **You are an AI agent** (Claude Code, Codex, Gemini, Cursor or anything else): read [`AGENTS.md`](../AGENTS.md) at the repo root, then [`brain/README.md`](brain/README.md). Do not read the whole codebase.
- ✍️ **You are writing or changing a doc**: follow the [Guide](GUIDE.md). It holds the naming, frontmatter, statuses, colours and badges every file uses.

<br />

<h2 id="folders">📁 Folders</h2>

Folder — Reader — What lives there

- 🧠 [`brain/`](brain/README.md) — Agents — The second brain: overview, current state, next task, invariants, open questions and one area note per package.
- ⚖️ [`decisions/`](decisions/README.md) — Both — Repo-wide decisions: choices that shape more than one package.
- 📦 [`packages/`](packages/codemap/README.md) — Both — One folder per package, with its own README, plans, task board and package-only decisions. Today: [`packages/codemap/`](packages/codemap/README.md).
- 📖 [`glossary.md`](glossary.md) — Both — The project's words and exactly what they mean.
- 💡 [`GUIDE.md`](GUIDE.md) — Both — How every doc is named, shaped and styled, including the package-prefixed ids.

<br />

<h2 id="how-the-parts-fit-together">🔗 How the parts fit together</h2>

A fact lives in exactly one place and every other file links to it.

```text
packages/<pkg>/plans/      what to build and why ──────────┐
packages/<pkg>/decisions/  package-only choices ───────────┤
decisions/                 repo-wide choices ──────────────┤
                                                           ▼
packages/<pkg>/tasks/      the slices agents build, one by one ──► code ──► graph/ notes (from CM-T-027)
                                                           │
brain/      state + one area note per package link all of the above for agents
glossary    the words every file above uses
```

- A **plan** is split into **tasks**. A task links back to its plan and to the **decisions** it relies on.
- When an agent finishes a task, it updates the task, the [board](packages/codemap/tasks/README.md), the [brain](brain/README.md) and any doc that changed. The rules are in [`AGENTS.md`](../AGENTS.md).

<br />

<h2 id="checks">🧪 Checks</h2>

The docs check is the `docs-check` subcommand of the package this folder plans, run through `pnpm codemap` (local) or `pnpm codemap:ci` (CI), so it does not exist yet; it arrives in [CM-T-021](packages/codemap/tasks/021-docs-check-frontmatter.md) to [CM-T-024](packages/codemap/tasks/024-docs-check-links-and-map.md) and is wired into CI in [CM-T-027](packages/codemap/tasks/027-dogfood-wiring.md). Until then the checks are:

- `pnpm exec prettier --check docs AGENTS.md CLAUDE.md GEMINI.md` — formatting, with the toolkit's root Prettier preset;
- a read-through of every link and every id you touched, because nothing checks them yet.

<br />

<h2 id="structure">🎍 Structure</h2>

```text
docs/
├── README.md                 you are here
├── GUIDE.md                  how every doc is named, shaped and styled
├── glossary.md
├── brain/                    the agent map
│   ├── README.md             overview, state, next
│   ├── map.md                every link between docs, as edges
│   ├── invariants.md
│   ├── open-questions.md
│   └── areas/
│       └── codemap.md        one area per package
├── decisions/                repo-wide: README.md, _template.md, 006-…
└── packages/
    └── codemap/
        ├── README.md         the package's docs home
        ├── decisions/        package-only: README.md, _template.md, 001-… to 006-…
        ├── plans/            README.md, _template.md, 001-codemap-package.md
        └── tasks/            README.md (the board), _template.md, 001-… to 029-…
```
