---
id: brain
type: brain-entry
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧠 Brain 🧠</h1>

<h3 align="center">The agent guide: where everything is, what to read in which order, the rules, and the next task.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/AGENTS-16a34a?style=for-the-badge&labelColor=353535" alt="Agents" />
    <img src="https://img.shields.io/badge/ZOOM_IN-7c3aed?style=for-the-badge&labelColor=353535" alt="Zoom in" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** read at the start of every agent session, so keep it short and keep every section. Rewrite **Modules** when a module is added, and nothing else by hand: **Next up** is generated.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Reading order](#reading-order)
- [Next up](#next-up)
- [Where everything is](#where-everything-is)
- [Modules](#modules)
- [Rules](#rules)

<br />

<h2 id="reading-order">🔎 Reading order</h2>

Read in this order and stop as soon as you have enough. Never read the whole repo.

1. This file.
2. [`product.md`](./product.md) — what the toolkit is, the invariants that must never break, the main flows, and the repo-wide decisions.
3. The README of the module you are working in: its goal, code, rules, decisions and task table.
4. The task file, and only the files its `links` and `graph` point at.
5. Graph notes for the task's `graph` ids: `../graph/notes/<path>.yml`. Facts (types, callers) are in `../graph/facts/<path>.json`.
6. Only now open source files, and only those the notes point at.
7. Words: [`../glossary.md`](../glossary.md) when a capitalised term is unclear.

Never load for a coding task: `../project/` (the human manual, which retells this), `cancelled` tasks, and superseded decisions unless a link points there.

<br />

<h2 id="next-up">🎯 Next up</h2>

<!-- BEGIN GENERATED next-up: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

`done 0 · todo 30 · cancelled 0 · ready 1`

| Order | Task                                                                 | Title                                    | Depends on | Status              |
| ----- | -------------------------------------------------------------------- | ---------------------------------------- | ---------- | ------------------- |
| 1     | [codemap/cli/T-001](./modules/codemap/cli/T-001-package-skeleton.md) | Package skeleton and the codemap command | —          | 🟢 ready · **next** |

<!-- END GENERATED next-up -->

<br />

<h2 id="where-everything-is">🗺️ Where everything is</h2>

```text
brain/
├── README.md        this file
├── product.md       the product, invariants, main flows, repo-wide decisions and questions
└── modules/
    └── <module>/
        ├── README.md          goal, sub-modules, code, rules, decisions, open questions, generated task table
        ├── T-001-<slug>.md    one small task per file
        └── <sub-module>/      the same shape, nested
../project/          the human manual, as numbered chapters
../graph/            the code graph: generated facts, agent-written notes, the viewer
../glossary.md       the project's words
```

```text
what the toolkit is, why a rule exists    product.md, and each module README's Decisions
what a module should do             the module README's Goal
the work to do, its status          T-nnn files (the task file is the source of truth)
the next task, the task tables      generated from the task files, never written by hand
types, signatures, call edges       ../graph/facts/**.json   (generated, never edit)
business meaning of code            ../graph/notes/**.yml    (agent-written)
the human story                     ../project/              (update when behaviour a reader sees changes)
```

<br />

<h2 id="modules">📦 Modules</h2>

In the order the next-task rule searches them. A module's own tasks come before its sub-modules, which its README lists in order. In this monorepo each package is a top-level module here. If the Owner names a module, search only that one.

1. [`codemap`](./modules/codemap/README.md) — the `@sgx4u/codemap` package, with the sub-modules [`codemap/cli`](./modules/codemap/cli/README.md), [`codemap/extract`](./modules/codemap/extract/README.md), [`codemap/notes`](./modules/codemap/notes/README.md), [`codemap/graph`](./modules/codemap/graph/README.md), [`codemap/viewer`](./modules/codemap/viewer/README.md) and [`codemap/docs`](./modules/codemap/docs/README.md).
2. [`verification`](./modules/verification/README.md) — the checklist that says a package is good to go, what already runs by itself, and the three tasks that make the rest run by itself. **Start here for package verification.**
3. The library packages, one module each, in alphabetical order. Each has one task, `<pkg>/T-001`, "Verify @sgx4u/<pkg>": `done` for the six that were verified by hand on 2026-12-03 (`boolean`, `contrast`, `india`, `llm-json`, `redact`, `to-markdown`, so do not redo them) and `todo` for the rest, which cannot start until `verification/T-003` is done.
    - [`array`](./modules/array/README.md)
    - [`boolean`](./modules/boolean/README.md)
    - [`chunk`](./modules/chunk/README.md)
    - [`contrast`](./modules/contrast/README.md)
    - [`date-time`](./modules/date-time/README.md)
    - [`india`](./modules/india/README.md)
    - [`llm-json`](./modules/llm-json/README.md)
    - [`number`](./modules/number/README.md)
    - [`object`](./modules/object/README.md)
    - [`redact`](./modules/redact/README.md)
    - [`retry`](./modules/retry/README.md)
    - [`sanitize`](./modules/sanitize/README.md)
    - [`string`](./modules/string/README.md)
    - [`to-markdown`](./modules/to-markdown/README.md)
    - [`tool-schema`](./modules/tool-schema/README.md)
    - [`unicode-guard`](./modules/unicode-guard/README.md)
4. The workspace packages that are never published: [`config`](./modules/config/README.md) (the five presets) and [`internal`](./modules/internal/README.md).

<br />

<h2 id="rules">📏 Rules</h2>

The workflow around these rules is in [`AGENTS.md`](../../AGENTS.md). How each file is written is in the [Guide](../GUIDE.md).

<h3 id="statuses">🚦 Statuses</h3>

- **Tasks:** `todo`, `done` or `cancelled`, and nothing else on `develop`. A task is set to `done` inside its own implementing pull request, so it turns `done` exactly when that pull request merges. In progress and in review are not written anywhere: a `task/<module>-T-nnn` branch with no pull request means in progress, and an open pull request means in review. Only the Owner cancels a task.
- **Checklists:** in a task file, tick a done item as `- [✔]` (U+2714, a heavy check mark), and leave an open one as `- [ ]`. Never write `- [x]` or `- [X]`.
- **Decisions:** `proposed` → `accepted`, or `superseded` when a newer decision replaces it, or `cancelled` when the Owner drops it. An accepted decision is never rewritten; a new decision supersedes it.
- **Open questions:** open until the Owner answers, then answered, with the answer recorded.

<h3 id="next-task-rule">🎯 The next-task rule</h3>

The next task is the lowest-numbered `todo` task whose `depends_on` tasks are all `done` on `develop`, skipping any task with an open pull request or a `task/<module>-T-nnn` branch.

- Search modules in the order listed under [Modules](#modules). Inside a module, its own tasks go first by number, then its sub-modules in the order its README lists them.
- If the Owner names a module, search only that module and its sub-modules. If the Owner names a task, take it only if it is ready.
- Nothing ready? Stop and report what blocks each `todo` task.
- The **Next up** list above shows the result, but check open pull requests and branches yourself before you start: the list reads files on `develop`, not work in flight.

<h3 id="ids-and-branches">🏷️ Ids and branches</h3>

- Ids are scoped to their module path: task `bookmarks/tags/T-001`, decision `bookmarks/tags/D-002`, question `bookmarks/tags/Q-001`. Numbers count per module and are never reused.
- Repo-wide decisions, questions and invariants live in [`product.md`](./product.md) with bare ids: `D-001`, `Q-001`, `I-1`.
- Inside its own module a file may write the short id; anywhere else write the full id.
- A task's branch is `task/<module path with - for />-T-nnn`: `task/bookmarks-tags-T-001`.

<h3 id="who-decides">⚖️ Who decides</h3>

Only the Owner accepts a decision; an agent never accepts one on its own, and "do this task" is not acceptance. A decision the Owner already agreed to in the conversation is written `accepted`, with the date and a short quote of the Owner's words on its status line; only a choice the Owner has not agreed to is written `proposed`. An `accepted` decision is final: build on it without asking again. An agent may write an open question with a safe default; only the Owner answers it or cancels a decision.

<h3 id="generated-blocks">🤖 Generated blocks</h3>

The **Next up** list and every module's task table sit between `BEGIN GENERATED` and `END GENERATED` markers and are written by `pnpm codemap` from the task files. Never edit one by hand, and never keep a board by hand. If the project has no generator yet, leave the blocks as they are and say so in the pull request.

<h3 id="public-safe">🛡️ Public-safe docs</h3>

`docs/` and the root `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` are committed in every repo, public ones included, so no doc may hold a secret or anything sensitive. Check every changed line against the [list in the Guide](../GUIDE.md#public-safe-docs) before every commit that touches docs.
