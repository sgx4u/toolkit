<div align="center">
    <a href="./README.md">
        <img src="../logo.svg" width="75" alt="Project Docs" />
    </a>

<h1 align="center">🌿 Toolkit Docs 🌿</h1>

<h3 align="center">The permanent docs of the codemap work: a plan, its decisions and its tasks, in the layout every project will use.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/PLAN_P--001-2563eb?style=for-the-badge&labelColor=353535" alt="Plan P-001" />
    <img src="https://img.shields.io/badge/2ND_BRAIN-16a34a?style=for-the-badge&labelColor=353535" alt="2nd Brain" />
    <img src="https://img.shields.io/badge/CODE_GRAPH-ea580c?style=for-the-badge&labelColor=353535" alt="Code Graph" />
</p>
</div>

<br />

> [!IMPORTANT]
> **Scope.** This folder follows the permanent docs standard from the [templates repository](https://github.com/sgx4u/templates/tree/develop/docs), but it covers only the `@sgx4u/codemap` work ([P-001](./plans/001-codemap-package.md)). The rest of the toolkit is still documented in the package READMEs and [CONTRIBUTING.md](../CONTRIBUTING.md); moving it into this layout is a later plan. There is no `project/` manual and no `graph/` folder yet: the first belongs to that later migration, the second is created by the codemap tool itself in [T-027](./tasks/027-dogfood-wiring.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Where to start](#where-to-start)
- [Folders](#folders)
- [How the parts fit together](#how-the-parts-fit-together)
- [Checks](#checks)
- [Structure](#structure)

<br />

<h2 id="where-to-start">🚪 Where to start</h2>

- 🧑‍💻 **You are the Owner** and want to review the proposal: read [the plan](./plans/001-codemap-package.md), then the six [decisions](./decisions/README.md), then skim the [task board](./tasks/README.md). Agree the plan and accept the decisions to unblock the first task. The five [open questions](./brain/open-questions.md#answered) were answered on 2026-12-10; each default was accepted.
- 🤖 **You are an AI agent** (Claude Code, Codex, Gemini, Cursor or anything else): read [`AGENTS.md`](../AGENTS.md) at the repo root, then [`brain/README.md`](./brain/README.md). Do not read the whole codebase.
- ✍️ **You are writing or changing a doc**: follow the [Guide](./GUIDE.md). It holds the naming, frontmatter, statuses, colours and badges every file uses.

<br />

<h2 id="folders">📁 Folders</h2>

Folder — Reader — What lives there

- 🧠 [`brain/`](./brain/README.md) — Agents — The second brain: overview, current state, next task, invariants, open questions and the area notes.
- ⚖️ [`decisions/`](./decisions/README.md) — Both — One file per decision: the choice, the options that lost, and what it changes.
- 🗺️ [`plans/`](./plans/README.md) — Both — What a feature should do and why, before it is built.
- ✅ [`tasks/`](./tasks/README.md) — Agents first — The work items agents pick one by one, with status, dependencies, files, an acceptance checklist and progress.
- 📖 [`glossary.md`](./glossary.md) — Both — The project's words and exactly what they mean.
- 💡 [`GUIDE.md`](./GUIDE.md) — Both — How every doc is named, shaped and styled. Kept as in the template, with the paths adapted to this repository.

<br />

<h2 id="how-the-parts-fit-together">🔗 How the parts fit together</h2>

A fact lives in exactly one place and every other file links to it.

```text
plans/      what to build and why ──────────┐
decisions/  the choices that shape it ──────┤
                                            ▼
tasks/      the slices agents build, one by one ──► code ──► graph/ notes (from T-027)
                                            │
brain/      state + area notes link all of the above for agents
glossary    the words every file above uses
```

- A **plan** is split into **tasks**. A task links back to its plan and to the **decisions** it relies on.
- When an agent finishes a task, it updates the task, the [board](./tasks/README.md), the [brain](./brain/README.md) and any doc that changed. The rules are in [`AGENTS.md`](../AGENTS.md).

<br />

<h2 id="checks">🧪 Checks</h2>

`pnpm docs:check` is the second command of the package this folder plans, so it does not exist yet; it arrives in [T-021](./tasks/021-docs-check-frontmatter.md) to [T-024](./tasks/024-docs-check-links-and-map.md) and is wired into CI in [T-027](./tasks/027-dogfood-wiring.md). Until then the checks are:

- `pnpm exec prettier --check docs AGENTS.md CLAUDE.md GEMINI.md` — formatting, using [`docs/.prettierrc`](./.prettierrc) inside this folder;
- a read-through of every link and every id you touched, because nothing checks them yet.

<br />

<h2 id="structure">🎍 Structure</h2>

```text
docs/
├── README.md                 you are here
├── GUIDE.md                  how every doc is named, shaped and styled
├── glossary.md
├── .prettierrc               the docs format (tabs, width 120, single quotes)
├── .editorconfig             tabs for docs only
├── brain/                    the agent map
│   ├── README.md             overview, state, next
│   ├── map.md                every link between docs, as edges
│   ├── invariants.md
│   ├── open-questions.md
│   └── areas/
│       ├── codemap.md
│       └── docs-check.md
├── decisions/                README.md, _template.md, 001-… to 006-…
├── plans/                    README.md, _template.md, 001-codemap-package.md
└── tasks/                    README.md (the board), _template.md, 001-… to 029-…
```
