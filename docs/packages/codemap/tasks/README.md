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
> **How to use this file:** keep one row per task, in id order. The task file's frontmatter is the source of truth; this board mirrors it, and the agent that changes a task's status updates its row and the **Next** badge in the same commit. **Right now no task is ready**, because [CM-P-001](../plans/001-codemap-package.md) is `proposed`; the badge becomes `NEXT - CM-T-001` when the Owner agrees the plan.

<br />

<h2 id="board">📋 Board</h2>

| ID                                          | Task                                                       | Plan     | Depends on                   | Status  |
| ------------------------------------------- | ---------------------------------------------------------- | -------- | ---------------------------- | ------- |
| [CM-T-001](001-package-skeleton.md)         | Package skeleton and the codemap command                   | CM-P-001 | —                            | ⬜ todo |
| [CM-T-002](002-config-file.md)              | Config file: load, validate and publish the schema         | CM-P-001 | CM-T-001                     | ⬜ todo |
| [CM-T-003](003-fixture-and-discovery.md)    | Shelf fixture project and source discovery                 | CM-P-001 | CM-T-002                     | ⬜ todo |
| [CM-T-004](004-declaration-facts.md)        | Facts for functions, classes, types and constants          | CM-P-001 | CM-T-003                     | ⬜ todo |
| [CM-T-005](005-facts-files-and-update.md)   | Hashes and the facts files: `codemap update`               | CM-P-001 | CM-T-004                     | ⬜ todo |
| [CM-T-006](006-edges.md)                    | Import and call edges                                      | CM-P-001 | CM-T-005                     | ⬜ todo |
| [CM-T-007](007-nestjs-facts.md)             | NestJS facts                                               | CM-P-001 | CM-T-006                     | ⬜ todo |
| [CM-T-008](008-react-and-next-facts.md)     | React and Next.js facts                                    | CM-P-001 | CM-T-006                     | ⬜ todo |
| [CM-T-009](009-notes-and-stubs.md)          | Notes files and stubs in `update`                          | CM-P-001 | CM-T-005                     | ⬜ todo |
| [CM-T-010](010-check-command.md)            | `check`: drift, missing, stale and orphan                  | CM-P-001 | CM-T-009                     | ⬜ todo |
| [CM-T-011](011-prose-rules.md)              | Prose rules for notes                                      | CM-P-001 | CM-T-010                     | ⬜ todo |
| [CM-T-012](012-ack-command.md)              | `ack`: stamp reviewed notes                                | CM-P-001 | CM-T-010                     | ⬜ todo |
| [CM-T-013](013-graph-model.md)              | Graph model: layers, groups and ghost nodes                | CM-P-001 | CM-T-012, CM-T-007, CM-T-008 | ⬜ todo |
| [CM-T-014](014-layout-positions.md)         | Layout positions that stay put                             | CM-P-001 | CM-T-013                     | ⬜ todo |
| [CM-T-015](015-build-graph-json.md)         | `build`: graph.json and a view that notices when it is old | CM-P-001 | CM-T-014                     | ⬜ todo |
| [CM-T-016](016-viewer-page-shell.md)        | The page shell: one file that opens from disk              | CM-P-001 | CM-T-015                     | ⬜ todo |
| [CM-T-017](017-drill-down.md)               | Drill-down: go inside, breadcrumb and back                 | CM-P-001 | CM-T-016                     | ⬜ todo |
| [CM-T-018](018-node-details.md)             | Node cards and the right sidebar                           | CM-P-001 | CM-T-017                     | ⬜ todo |
| [CM-T-019](019-left-sidebar.md)             | Left sidebar: search, legend and "needs attention"         | CM-P-001 | CM-T-018                     | ⬜ todo |
| [CM-T-020](020-dialogs.md)                  | Dialogs: callers, props and why a note is stale            | CM-P-001 | CM-T-019                     | ⬜ todo |
| [CM-T-021](021-docs-check-frontmatter.md)   | `docs-check`: files, frontmatter and ids                   | CM-P-001 | CM-T-002                     | ⬜ todo |
| [CM-T-022](022-docs-check-references.md)    | `docs-check`: references and header badges                 | CM-P-001 | CM-T-021, CM-T-009           | ⬜ todo |
| [CM-T-023](023-docs-check-board.md)         | `docs-check`: the task board, indexes and manual chapters  | CM-P-001 | CM-T-022                     | ⬜ todo |
| [CM-T-024](024-docs-check-links-and-map.md) | `docs-check`: links and the brain map                      | CM-P-001 | CM-T-023                     | ⬜ todo |
| [CM-T-025](025-init-command.md)             | `init`: set a project up in one command                    | CM-P-001 | CM-T-012, CM-T-024           | ⬜ todo |
| [CM-T-026](026-viewer-browser-test.md)      | A real browser opens the view                              | CM-P-001 | CM-T-020, CM-T-025           | ⬜ todo |
| [CM-T-027](027-dogfood-wiring.md)           | Dogfood: the toolkit maps and checks itself                | CM-P-001 | CM-T-020, CM-T-024, CM-T-025 | ⬜ todo |
| [CM-T-028](028-dogfood-notes.md)            | Dogfood: notes for every exported declaration              | CM-P-001 | CM-T-027                     | ⬜ todo |
| [CM-T-029](029-publish-readiness.md)        | Ready to publish: README, packaging and a clean install    | CM-P-001 | CM-T-028                     | ⬜ todo |

<br />

<h2 id="picking-the-next-task">🎯 Picking the next task</h2>

When the Owner says "do the next task" (or anything like it):

1. **Check what is in flight.** Run `git fetch`, then look for open pull requests (`gh pr list --state open`) and remote `task/CM-T-xxx-…` branches. A task named by one of them belongs to someone else, so skip it. If a pull request was closed without merging, or a branch was abandoned, its task is still `todo` on `develop` and can be picked again.
2. **Find the ready tasks:** `todo` on `develop`, every `depends_on` task is `done` on `develop`, and the task's plan is `agreed`. A task of a plan that is still `proposed` is never ready.
3. **Take the lowest id.** That is the next task. If the Owner named a task, take that one instead, as long as it is ready.
4. **Nothing ready?** Stop and tell the Owner what blocks each `todo` task. Do not start a task whose dependencies are unfinished.

Right now [CM-P-001](../plans/001-codemap-package.md) is `proposed`, so no task is ready. When the Owner agrees it, CM-T-001 is the only ready task, then CM-T-002, and so on in id order; the task graph has a few branches (CM-T-007 and CM-T-008 both wait for CM-T-006), and the lowest id still wins when both are ready.

<br />

<h2 id="status-flow">🔄 Status flow</h2>

A task's status on `develop` is only ever `todo`, `done` or `cancelled`. The coding agent sets `done` in the same pull request that builds the task, so the task turns `done` on `develop` exactly when that pull request merges. Whether a task is in progress or in review shows from the open pull request and the `task/CM-T-xxx-…` branch, not from any commit to `develop`.

```text
develop:   ⬜ todo ───────── task PR merges (status done inside it) ───────► ✅ done

in flight: 🟡 in progress = a task/CM-T-xxx-… branch exists, no PR yet
           🟠 in review   = the task's PR is open

any status ──► ⛔️ cancelled   (only when the Owner says so)
```

| Moment              | Where it shows           | What changes                                                                                                   |
| ------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Work starts         | `task/CM-T-xxx-…` branch | `branch` set, first progress line                                                                              |
| While working       | `task/CM-T-xxx-…` branch | Acceptance boxes ticked as each one is proven, progress lines added                                            |
| Pull request opened | Open PR                  | `status: done` set, `pr` filled, board row and brain state updated; plan to `done` when this task completes it |
| Pull request merged | `develop`                | The task and board read `done`, with no extra step                                                             |
