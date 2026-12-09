<div align="center">
<h1 align="center">✅ Task Board ✅</h1>

<h3 align="center">Every work item in build order, with its status. Agents pick from here, one task at a time.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/BUILD_ORDER-2563eb?style=for-the-badge&labelColor=353535" alt="Build order" />
    <img src="https://img.shields.io/badge/NEXT_-_NONE-ea580c?style=for-the-badge&labelColor=353535" alt="Next: none" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** keep one row per task, in id order. The task file's frontmatter is the source of truth; this board mirrors it, and the agent that changes a task's status updates its row and the **Next** badge in the same commit. **Right now no task is ready**, because [P-001](../plans/001-codemap-package.md) is `proposed`; the badge becomes `NEXT - T-001` when the Owner agrees the plan.

<br />

<h2 id="board">📋 Board</h2>

| ID                                         | Task                                                       | Plan  | Depends on          | Status  |
| ------------------------------------------ | ---------------------------------------------------------- | ----- | ------------------- | ------- |
| [T-001](./001-package-skeleton.md)         | Package skeleton and the codemap command                   | P-001 | —                   | ⬜ todo |
| [T-002](./002-config-file.md)              | Config file: load, validate and publish the schema         | P-001 | T-001               | ⬜ todo |
| [T-003](./003-fixture-and-discovery.md)    | Shelf fixture project and source discovery                 | P-001 | T-002               | ⬜ todo |
| [T-004](./004-declaration-facts.md)        | Facts for functions, classes, types and constants          | P-001 | T-003               | ⬜ todo |
| [T-005](./005-facts-files-and-update.md)   | Hashes and the facts files: `codemap update`               | P-001 | T-004               | ⬜ todo |
| [T-006](./006-edges.md)                    | Import and call edges                                      | P-001 | T-005               | ⬜ todo |
| [T-007](./007-nestjs-facts.md)             | NestJS facts                                               | P-001 | T-006               | ⬜ todo |
| [T-008](./008-react-and-next-facts.md)     | React and Next.js facts                                    | P-001 | T-006               | ⬜ todo |
| [T-009](./009-notes-and-stubs.md)          | Notes files and stubs in `update`                          | P-001 | T-005               | ⬜ todo |
| [T-010](./010-check-command.md)            | `check`: drift, missing, stale and orphan                  | P-001 | T-009               | ⬜ todo |
| [T-011](./011-prose-rules.md)              | Prose rules for notes                                      | P-001 | T-010               | ⬜ todo |
| [T-012](./012-ack-command.md)              | `ack`: stamp reviewed notes                                | P-001 | T-010               | ⬜ todo |
| [T-013](./013-graph-model.md)              | Graph model: layers, groups and ghost nodes                | P-001 | T-012, T-007, T-008 | ⬜ todo |
| [T-014](./014-layout-positions.md)         | Layout positions that stay put                             | P-001 | T-013               | ⬜ todo |
| [T-015](./015-build-graph-json.md)         | `build`: graph.json and a view that notices when it is old | P-001 | T-014               | ⬜ todo |
| [T-016](./016-viewer-page-shell.md)        | The page shell: one file that opens from disk              | P-001 | T-015               | ⬜ todo |
| [T-017](./017-drill-down.md)               | Drill-down: go inside, breadcrumb and back                 | P-001 | T-016               | ⬜ todo |
| [T-018](./018-node-details.md)             | Node cards and the right sidebar                           | P-001 | T-017               | ⬜ todo |
| [T-019](./019-left-sidebar.md)             | Left sidebar: search, legend and "needs attention"         | P-001 | T-018               | ⬜ todo |
| [T-020](./020-dialogs.md)                  | Dialogs: callers, props and why a note is stale            | P-001 | T-019               | ⬜ todo |
| [T-021](./021-docs-check-frontmatter.md)   | `docs-check`: files, frontmatter and ids                   | P-001 | T-002               | ⬜ todo |
| [T-022](./022-docs-check-references.md)    | `docs-check`: references and header badges                 | P-001 | T-021, T-009        | ⬜ todo |
| [T-023](./023-docs-check-board.md)         | `docs-check`: the task board, indexes and manual chapters  | P-001 | T-022               | ⬜ todo |
| [T-024](./024-docs-check-links-and-map.md) | `docs-check`: links and the brain map                      | P-001 | T-023               | ⬜ todo |
| [T-025](./025-init-command.md)             | `init`: set a project up in one command                    | P-001 | T-012, T-024        | ⬜ todo |
| [T-026](./026-viewer-browser-test.md)      | A real browser opens the view                              | P-001 | T-020, T-025        | ⬜ todo |
| [T-027](./027-dogfood-wiring.md)           | Dogfood: the toolkit maps and checks itself                | P-001 | T-020, T-024, T-025 | ⬜ todo |
| [T-028](./028-dogfood-notes.md)            | Dogfood: notes for every exported declaration              | P-001 | T-027               | ⬜ todo |
| [T-029](./029-publish-readiness.md)        | Ready to publish: README, packaging and a clean install    | P-001 | T-028               | ⬜ todo |

<br />

<h2 id="picking-the-next-task">🎯 Picking the next task</h2>

When the Owner says "do the next task" (or anything like it):

1. **Check what is in flight.** Run `git fetch`, then look for open pull requests (`gh pr list --state open`) and remote `task/T-xxx-…` branches. A task named by one of them belongs to someone else, so skip it. If a pull request was closed without merging, or a branch was abandoned, its task is still `todo` on `develop` and can be picked again.
2. **Find the ready tasks:** `todo` on `develop`, every `depends_on` task is `done` on `develop`, and the task's plan is `agreed`. A task of a plan that is still `proposed` is never ready.
3. **Take the lowest id.** That is the next task. If the Owner named a task, take that one instead, as long as it is ready.
4. **Nothing ready?** Stop and tell the Owner what blocks each `todo` task. Do not start a task whose dependencies are unfinished.

Right now [P-001](../plans/001-codemap-package.md) is `proposed`, so no task is ready. When the Owner agrees it, T-001 is the only ready task, then T-002, and so on in id order; the task graph has a few branches (T-007 and T-008 both wait for T-006), and the lowest id still wins when both are ready.

<br />

<h2 id="status-flow">🔄 Status flow</h2>

A task's status on `develop` is only ever `todo`, `done` or `cancelled`. The coding agent sets `done` in the same pull request that builds the task, so the task turns `done` on `develop` exactly when that pull request merges. Whether a task is in progress or in review shows from the open pull request and the `task/T-xxx-…` branch, not from any commit to `develop`.

```text
develop:   ⬜ todo ───────── task PR merges (status done inside it) ───────► ✅ done

in flight: 🟡 in progress = a task/T-xxx-… branch exists, no PR yet
           🟠 in review   = the task's PR is open

any status ──► ⛔️ cancelled   (only when the Owner says so)
```

| Moment              | Where it shows        | What changes                                                                                                   |
| ------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------- |
| Work starts         | `task/T-xxx-…` branch | `branch` set, first progress line                                                                              |
| While working       | `task/T-xxx-…` branch | Acceptance boxes ticked as each one is proven, progress lines added                                            |
| Pull request opened | Open PR               | `status: done` set, `pr` filled, board row and brain state updated; plan to `done` when this task completes it |
| Pull request merged | `develop`             | The task and board read `done`, with no extra step                                                             |
