---
id: brain
type: brain-entry
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧠 Brain 🧠</h1>

<h3 align="center">Agent entry point: overview, live state, where the next task comes from, and links to zoom in.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/AGENTS-16a34a?style=for-the-badge&labelColor=353535" alt="Agents" />
    <img src="https://img.shields.io/badge/ZOOM_IN-7c3aed?style=for-the-badge&labelColor=353535" alt="Zoom in" />
</p>
</div>

<br />

> [!NOTE]
> **Scope.** This docs folder covers one piece of work, the codemap package ([CM-P-001](../packages/codemap/plans/001-codemap-package.md)). The rest of the toolkit keeps its READMEs and [CONTRIBUTING.md](../../CONTRIBUTING.md) until its own migration to this layout.

<br />

<h2 id="load-protocol">🔎 Load protocol</h2>

Read in this order and stop as soon as you have enough. Never read the whole repo.

1. This file.
2. [`../tasks/README.md`](../packages/codemap/tasks/README.md) → check open PRs and `task/CM-T-xxx` branches for work in flight, pick the task.
3. The task file → its `links` (plan, decisions, area note), one hop only.
4. [`invariants.md`](invariants.md) — always, it is short.
5. Graph notes for the task's `graph` ids, once they exist (from CM-T-027 on): `../graph/notes/<path>.yml`. Facts in `../graph/facts/<path>.json`.
6. Only now open source files, and only those the task and notes point at.
7. Words: [`../glossary.md`](../glossary.md) when a term is unclear.

Never load for a coding task: superseded decisions, done tasks (unless a link points there), and the other packages of the toolkit.

<br />

<h2 id="project">📦 Project</h2>

```text
name        @sgx4u/codemap — a CLI that maps a TypeScript repo into a drill-down graph and checks its docs
stack       Node >=22.12 · TS 6 · ts-morph 28 (exact pin) · Cytoscape.js 3 + fcose · yaml · zod 4 · Vitest · tsdown · pnpm 11 · Turborepo
layout      packages/codemap/src/<area>/<function>/…  (area folders, settled in Q-001) · bin "codemap" · fixtures in packages/codemap/test/fixtures/
commands    pnpm lint · typecheck · test · build · check   (the "full checks"; codemap and docs scripts arrive with CM-T-027)
branches    develop (default, PR only, squash) → production (release) · work on task/CM-T-xxx-<slug>
publish     the Owner publishes 0.1.0 from a laptop; no changeset until then (toolkit rule)
plan        CM-P-001, 29 tasks, behaviours 1 to 25
```

<br />

<h2 id="state">📍 State</h2>

Updated by the coding agent in each task's PR, before the PR is opened. Source of truth is task frontmatter; this is a cache.

```text
as of       2026-12-10
done        none
in flight   none (no open task PR, no task/CM-T-xxx branch)
next        none ready: CM-P-001 is proposed. When the Owner agrees it, CM-T-001 package-skeleton
then        CM-T-002 config-file → CM-T-003 fixture-and-discovery → CM-T-004 … (build order = id order)
plans       CM-P-001 proposed (0/29 tasks done)
decisions   CM-D-001 to CM-D-006 and D-006 proposed
open Qs     none open; Q-001 to Q-005 answered 2026-12-10, defaults accepted (open-questions.md)
blockers    the Owner must agree CM-P-001 and accept CM-D-001 to CM-D-006 and D-006
```

<br />

<h2 id="next">🎯 Where "next" comes from</h2>

`next` = lowest-id task that is `todo` on develop, whose `depends_on` are all `done` on develop and whose plan is `agreed`, skipping tasks with an open PR or a `task/CM-T-xxx` branch. A task's own PR sets it `done`, so no later step flips it. Full algorithm and status flow: [`../tasks/README.md#picking-the-next-task`](../packages/codemap/tasks/README.md#picking-the-next-task). The Owner may name a task instead. Binding rules: [`AGENTS.md`](../../AGENTS.md) at the repo root.

<br />

<h2 id="areas">🗺️ Areas</h2>

- **[codemap](areas/codemap.md)** — code `packages/codemap/` (planned); plans CM-P-001; decisions CM-D-001 CM-D-002 CM-D-003 CM-D-004 CM-D-005 CM-D-006 D-006; tasks CM-T-001 to CM-T-029; graph entry none yet

Edges between every doc: [`map.md`](map.md). Rules that must never break: [`invariants.md`](invariants.md). Questions waiting on the Owner: [`open-questions.md`](open-questions.md).

<br />

<h2 id="sources-of-truth">🧾 Sources of truth</h2>

```text
task status / deps / checklist   tasks/<nnn>-*.md frontmatter + body   (board + State mirror it)
feature intent                   plans/<nnn>-*.md
why a rule exists                decisions/<nnn>-*.md   (accepted only; proposed = not yet binding)
term meaning                     glossary.md
formats of facts, notes, graph   plans/001-codemap-package.md#data-contract
types, signatures, call edges    graph/facts/**.json    (generated, never edit; from CM-T-027 on)
business meaning of code         graph/notes/**.yml     (agent-written; from CM-T-027 on)
```
