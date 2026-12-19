---
id: brain
type: brain-entry
updated: 2026-12-18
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
> **How to use this file:** read at the start of every agent session. Rewrite **Modules** when a module is added, and nothing else by hand: **Next up** is generated.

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
2. [`product.md`](./product.md) — what the toolkit is, the invariants, the main flows and the repo-wide decisions.
3. The README of the module you are working in: goal, code, rules, decisions and task table.
4. The task file, and only the files its `links` point at.
5. Only now open source files, and only those the task and the module README point at.
6. Words: [`../glossary.md`](../glossary.md) when a capitalised term is unclear.

Never load for a coding task: `../project/` (the human manual, which retells this), `cancelled` tasks, and superseded decisions unless a link points there.

<br />

<h2 id="next-up">🎯 Next up</h2>

<!-- BEGIN GENERATED next-up: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

`done 0 · todo 0 · cancelled 0 · ready 0`

Nothing is ready: there is no task left to do.

<!-- END GENERATED next-up -->

<br />

<h2 id="where-everything-is">🗺️ Where everything is</h2>

```text
brain/
├── README.md        this file
├── product.md       the product, invariants, main flows, repo-wide decisions and questions
└── modules/
    └── <module>/
        ├── README.md          goal, code, rules, decisions, open questions, generated task table
        ├── T-001-<slug>.md    one small task per file
        └── <sub-module>/      the same shape, nested
../project/          the human manual, as numbered chapters
../glossary.md       the project's words
```

```text
what the toolkit is, why a rule exists    product.md, and each module README's Decisions
what a module should do                   the module README's Goal
the work to do, its status                T-nnn files (the task file is the source of truth)
the next task, the task tables            generated from the task files, never written by hand
types, signatures                         the source and each function's JSDoc
the human story                           ../project/
```

<br />

<h2 id="modules">📦 Modules</h2>

In the order the next-task rule searches them. A module's own tasks come before its sub-modules, which its README lists in order. Each library under `packages/` is a top-level module. If the Owner names a module, search only that one.

1. [`array`](./modules/array/README.md) — the `@sgx4u/array` package. Its manual is [`../project/array/README.md`](../project/array/README.md).
2. [`boolean`](./modules/boolean/README.md) — the `@sgx4u/boolean` package. Its manual is [`../project/boolean/README.md`](../project/boolean/README.md).
3. [`chunk`](./modules/chunk/README.md) — the `@sgx4u/chunk` package. Its manual is [`../project/chunk/README.md`](../project/chunk/README.md).
4. [`contrast`](./modules/contrast/README.md) — the `@sgx4u/contrast` package. Its manual is [`../project/contrast/README.md`](../project/contrast/README.md).
5. [`verification`](./modules/verification/README.md) — what "verified" means for a package, and the scripts that check it.

A new package joins this list when its module is added.

<br />

<h2 id="rules">📏 Rules</h2>

The workflow around these rules is in [`AGENTS.md`](../../AGENTS.md). How each file is written is in the [Guide](../GUIDE.md).

<h3 id="statuses">🚦 Statuses</h3>

- **Tasks:** `todo`, `done` or `cancelled`, and nothing else on `develop`. A task is set to `done` inside its own pull request, so it turns `done` exactly when that pull request merges. In progress and in review are not written anywhere: a `task/<module>-T-nnn` branch with no pull request means in progress, and an open pull request means in review. Only the Owner cancels a task.
- **Checklists:** tick a done item as `- [✔]` (U+2714), and leave an open one as `- [ ]`. Never write `- [x]` or `- [X]`.
- **Decisions:** `proposed` → `accepted`, or `superseded` when a newer decision replaces it, or `cancelled` when the Owner drops it. An accepted decision is never rewritten; a new decision supersedes it.
- **Open questions:** open until the Owner answers, then answered, with the answer recorded.

<h3 id="next-task-rule">🎯 The next-task rule</h3>

The next task is the lowest-numbered `todo` task whose `depends_on` tasks are all `done` on `develop`, skipping any task with an open pull request or a `task/<module>-T-nnn` branch. A `cancelled` dependency is not `done`: the work it stood for was never built, so the waiting task stays off the list until the Owner removes that entry from its `depends_on` or cancels it too.

- Search modules in the order listed under [Modules](#modules). Inside a module, its own tasks go first by number, then its sub-modules in the order its README lists them.
- If the Owner names a module, search only that module and its sub-modules. If the Owner names a task, take it only if it is ready.
- Nothing ready? Stop and report what blocks each `todo` task.
- The **Next up** list shows the result, but check open pull requests and branches yourself: the list reads files on `develop`, not work in flight.

<h3 id="ids-and-branches">🏷️ Ids and branches</h3>

- Ids are scoped to their module path: task `array/T-001`, decision `array/D-002`, question `array/Q-001`. Numbers count per module and are never reused.
- Repo-wide decisions, questions and invariants live in [`product.md`](./product.md) with bare ids: `D-001`, `Q-001`, `I-1`.
- Inside its own module a file may write the short id; anywhere else write the full id.
- A task's branch is `task/<module path with - for />-T-nnn`, such as `task/array-T-001`.

<h3 id="who-decides">⚖️ Who decides</h3>

Only the Owner accepts a decision; an agent never accepts one on its own, and "do this task" is not acceptance. A decision the Owner already agreed to in the conversation is written `accepted`, with the date and a short quote of the Owner's words on its status line; only a choice the Owner has not agreed to is written `proposed`. An `accepted` decision is final: build on it without asking again. An agent may write an open question with a safe default; only the Owner answers it or cancels a decision.

<h3 id="generated-blocks">🤖 Generated blocks</h3>

The **Next up** list and every module's task table sit between `BEGIN GENERATED` and `END GENERATED` markers and are written by `pnpm tasks` from the task files; `pnpm check` fails when one is stale. Never edit one by hand, and never keep a board by hand.

<h3 id="public-safe">🛡️ Public-safe docs</h3>

`docs/` and the root `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` are committed in every repo, public ones included, so no doc may hold a secret or anything sensitive. Check every changed line against the [list in the Guide](../GUIDE.md#public-safe-docs) before every commit that touches docs.
