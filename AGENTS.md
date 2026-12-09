<div align="center">
<h1 align="center">🤖 Agent Rules 🤖</h1>

<h3 align="center">Binding rules for every AI agent in this repo: where to start, how to work a task, and how to hand it back.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/BINDING-dc2626?style=for-the-badge&labelColor=353535" alt="Binding" />
    <img src="https://img.shields.io/badge/ONE_TASK_PER_PR-2563eb?style=for-the-badge&labelColor=353535" alt="One task per PR" />
</p>
</div>

<br />

> [!NOTE]
> **Scope.** These rules apply to every task in [`docs/packages/codemap/tasks/`](docs/packages/codemap/tasks/README.md), which today means the codemap plan ([CM-P-001](docs/packages/codemap/plans/001-codemap-package.md)). Work on other toolkit packages follows [`CONTRIBUTING.md`](CONTRIBUTING.md) and the package READMEs until the toolkit is migrated to the docs layout.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Start here](#start-here)
- [Doing the next task](#doing-the-next-task)
- [Task status](#task-status)
- [Docs that travel with every task](#docs-that-travel-with-every-task)
- [When you are unsure](#when-you-are-unsure)
- [Git and pull requests](#git-and-pull-requests)
- [Project rules](#project-rules)
- [Commands](#commands)

<br />

<h2 id="start-here">🚪 Start here</h2>

0. **Check that the plan is agreed.** A task of a plan that is still `proposed` is not ready. Stop and tell the Owner; never agree a plan yourself.
1. Read [`docs/brain/README.md`](docs/brain/README.md) and follow its load protocol. It gives the overview, the current state and the next task.
2. Do not read the whole codebase or the human manual in `docs/project/`. Zoom in only through the links the brain, the task and the graph notes give you.
3. Use the words in [`docs/glossary.md`](docs/glossary.md) exactly.
4. Never break a rule in [`docs/brain/invariants.md`](docs/brain/invariants.md).

<br />

<h2 id="doing-the-next-task">🎯 Doing the next task</h2>

When the Owner says "do the next task", "continue", "pick up the next ticket" or similar:

1. **Check what is in flight.** Run `git fetch`, then look for open pull requests (`gh pr list --state open`) and remote `task/CM-T-xxx-…` branches. A task named by one of them belongs to someone else.
2. **Pick.** Follow [`docs/packages/codemap/tasks/README.md#picking-the-next-task`](docs/packages/codemap/tasks/README.md#picking-the-next-task): the lowest-id task that is `todo` on `develop` whose `depends_on` tasks are all `done` on `develop`, and whose plan is `agreed`, skipping any task with an open pull request or an existing `task/CM-T-xxx-…` branch. If the Owner named a task, take it only if it is ready. If nothing is ready, stop and report what blocks each task.
3. **Branch.** Create `task/CM-T-xxx-<short-slug>` from `develop`.
4. **Mark it started** on the task branch: `branch`, `updated` and the first progress line. Leave `status: todo`; the branch itself shows that work is in progress.
5. **Load context** the brain's way: the task, its `links`, its `graph` notes, then only the source files those point at.
6. **Build** exactly the task's scope. Write the tests first where you can. Anything outside scope becomes a new `todo` task file (next free id, added to the board), not extra code.
7. **Prove it.** Tick each acceptance box only when a test or check proves it. Add a progress line per meaningful step.
8. **Update the docs** listed in the next section.
9. **Check.** The full checks must pass (see [Commands](#commands)). From CM-T-027 on that includes `pnpm codemap:check` and `pnpm docs:check`; before then, run `pnpm exec prettier --check docs AGENTS.md CLAUDE.md GEMINI.md` and read every link and id you touched.
10. **Hand back.** Before you open the pull request, set `status: done` and tick every proven acceptance box, then fill `pr`, update the board row and brain **State**, set the plan to `done` if this task completes it, meaning every task in the plan is now `done`, and push. Then open a ready-for-review pull request, so the task is `done` on `develop` exactly when it merges. Then stop and report: the task id, the PR link, and whether checks passed.

Work one task per session unless the Owner asks for more.

<br />

<h2 id="task-status">🚦 Task status</h2>

You own task status. Nobody else updates it.

On `develop`, a task is `todo`, `done` or `cancelled`. `in-progress` and `in-review` are not statuses in a task file; they describe work in flight, which shows from the `task/CM-T-xxx-…` branch and the open pull request.

| Status      | Set when                                                            | Set by                              |
| ----------- | ------------------------------------------------------------------- | ----------------------------------- |
| `todo`      | The task is written, or its pull request was closed without merging | Whoever writes it                   |
| `done`      | In the task's own pull request, before it is opened                 | The agent doing the task            |
| `cancelled` | The Owner drops the task                                            | Any agent, on the Owner's word only |

| In flight   | Shows from                                          |
| ----------- | --------------------------------------------------- |
| in progress | A `task/CM-T-xxx-…` branch with no pull request yet |
| in review   | The task's open pull request                        |

The task file's frontmatter is the source of truth. The board in [`docs/packages/codemap/tasks/README.md`](docs/packages/codemap/tasks/README.md) and the **State** block in the brain mirror it, and change in the same commit.

<br />

<h2 id="docs-that-travel-with-every-task">📝 Docs that travel with every task</h2>

Every task's pull request carries its own doc updates. Skip an item only when the task did not touch it.

- **Task file:** status, `pr`, ticked acceptance boxes, progress lines, a **Handoff** note for anything surprising, and `graph` ids for the nodes it created or changed.
- **Board and brain:** the board row, the brain **State**, and the area note's **Code** and **State** if entry points or status moved. Add new edges to [`docs/brain/map.md`](docs/brain/map.md).
- **Graph notes (from CM-T-027 on; skip before then):** run `pnpm codemap:update`, edit only the missing, stale and orphan ids it lists, then `pnpm codemap:ack --all-edited`, `pnpm codemap:check` and `pnpm codemap:build`. Never edit `docs/graph/facts/` or `docs/graph/view/`. The rules are in the plan's [data contract](docs/packages/codemap/plans/001-codemap-package.md#data-contract), and in `docs/graph/README.md` once CM-T-027 creates it.
- **Manual:** if a reader of `docs/project/` would now be misled (a flow, a rule, a command, a config value, the architecture), update that chapter in its friendly voice.
- **Glossary:** add any new term.
- **Plans:** agents may write a new plan only as `proposed`. Never change an agreed plan's behaviour on your own. If building shows it is wrong, raise an open question.
- **Decisions:** agents may write a new decision only as `proposed`. Never edit an accepted decision; supersede it.
- **Who accepts:** only the Owner moves a plan or a decision out of `proposed`. Never accept, agree or mark one approved yourself, even when the Owner seems to imply it; ask.
- **Invariants:** add a line when an accepted decision creates a hard rule.

All markdown follows [`docs/GUIDE.md`](docs/GUIDE.md): the centred header with icons, badges, `h2` ids, generous spacing.

<br />

<h2 id="when-you-are-unsure">❓ When you are unsure</h2>

- Do not make product decisions. Add a question to [`docs/brain/open-questions.md`](docs/brain/open-questions.md) with the next `Q-` id, apply the safest default, say so in the pull request and the task's **Handoff**, and keep going.
- If the task cannot be finished without the answer, leave it `todo`, push the branch, and report the blocker instead of guessing.

<br />

<h2 id="git-and-pull-requests">🌿 Git and pull requests</h2>

- Branch from `develop` as `task/CM-T-xxx-<short-slug>`. One task per branch and per pull request.
- **Never push to `develop`, `main` or any shared branch.** Everything arrives through a pull request.
- **Never force-push**, never rewrite pushed history, never merge your own pull request.
- Open pull requests **ready for review, never as drafts.**
- Title: what changed for the project, in plain words. The body names the task id in its first sentence, explains the constraint, the mechanism and the rejected alternative in prose, and lists the commands that ran with their results.
- Commit messages: imperative Conventional Commit subject, then a short prose body. Footer `Refs: CM-T-xxx`.
- Never commit secrets, env files, real keys or connection strings.
- **Docs must be public-safe.** `docs/` and the root agent files are committed in this public repository. They must hold no secrets or sensitive information: no keys, tokens, passwords, connection strings, private URLs or hostnames, email addresses, phone numbers, local paths or user names. Before every commit that touches docs, scan the changed files and remove or generalise anything that should not be public.

<br />

<h2 id="project-rules">📏 Project rules</h2>

**Docs standard**

- Docs follow [`docs/GUIDE.md`](docs/GUIDE.md). Every file is formatted with the toolkit's root Prettier preset (`@sgx4u/prettier-config`: width 80, double quotes). `docs/` has no Prettier or EditorConfig file of its own. Run Prettier on the files you touch before every commit.
- A monorepo keeps one root `docs/`. Repo-wide parts (README home, Guide, glossary, brain, repo-wide decisions, graph) live at the root of `docs/`; each package has `docs/packages/<pkg>/` with its own README, plans, tasks and board, and its own decisions. Ids of a package carry its prefix, `CM-` for codemap.
- The plan's [data contract](docs/packages/codemap/plans/001-codemap-package.md#data-contract) is the format of facts, notes, ids, hashes and `graph.json`. Do not invent a second format; if it is wrong, raise an open question.
- Do not start any task until [CM-P-001](docs/packages/codemap/plans/001-codemap-package.md) is `agreed`. Decisions CM-D-001 to CM-D-005 and D-006 are accepted together with it, by the Owner.

**Codemap package (`packages/codemap`)**

- Pure TypeScript; no Python anywhere. Runtime `node`, ESM and CommonJS, built with tsdown, tested with Vitest at the package's coverage thresholds.
- The tool never writes prose, never calls a language model, never puts source code in facts, notes or the view, and the page never makes a network request ([invariants](docs/brain/invariants.md)).
- Output must be deterministic and identical on Windows and Linux: sorted keys, no timestamps, no absolute paths, `/` in ids and paths, line endings normalised before hashing. The Owner runs the tasks on Windows, so scripts and tests must not rely on a Unix shell.
- Pin `ts-morph` to an exact version. Add any other dependency to the `catalog:` in `pnpm-workspace.yaml`, with a reason in the pull request.

**Toolkit conventions that apply to every package** (details in [`CONTRIBUTING.md`](CONTRIBUTING.md) and the root [`README.md`](README.md))

- TypeScript strict, ESM source with relative `.js` specifiers, `import type` for types, `Type[]` for arrays, and top-down function declarations (the exported function first, then its callees in call order).
- One folder per function inside its area folder: `<name>.ts`, `<name>.type.ts` for public types, `<name>.test.ts`, and `<name>.md` for functions exported from `src/index.ts`. No `internal/` folder; shared code goes in `utils`, `constants` or `data` only when two functions use it ([Q-001](docs/brain/open-questions.md#answered)).
- A runtime dependency on another toolkit package is `workspace:^`, a dev tool is `workspace:*`, a third-party version is `catalog:`. `turbo boundaries` must pass.
- **Do not publish, tag, add a changeset or edit `release.yml`.** Changesets start with the first public release, and the Owner publishes `0.1.0` from a laptop.
- Do not touch other packages. A change outside `packages/codemap`, `docs/` and the files a task lists belongs in its own task.
- Fill in `.github/PULL_REQUEST_TEMPLATE.md` for every pull request, and write the commit bodies and the description in prose, as the repository's merged pull requests do.

<br />

<h2 id="commands">⌨️ Commands</h2>

Run from the repository root. They work in PowerShell, cmd and bash.

| Command                                           | Use                                                                                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm install`                                    | Install dependencies                                                                            |
| `pnpm --filter @sgx4u/codemap test`               | The package's tests with coverage                                                               |
| `pnpm --filter @sgx4u/codemap typecheck`          | The package's type check                                                                        |
| `pnpm --filter @sgx4u/codemap lint`               | The package's lint                                                                              |
| `pnpm lint`                                       | Package lint tasks, then root ESLint                                                            |
| `pnpm typecheck`                                  | Package type checks, then the generator                                                         |
| `pnpm test`                                       | Every package's tests, then the script tests                                                    |
| `pnpm build`                                      | Build every package                                                                             |
| `pnpm check`                                      | Boundaries, sherif, link check, type checks, `check:package` (publint, attw) and the pack check |
| `pnpm exec turbo gen package`                     | The package generator (used once, by CM-T-001)                                                  |
| `pnpm exec prettier --check <paths>`              | Formatting; `pnpm format:check` runs it on the whole repository                                 |
| `pnpm codemap:update` _(from CM-T-027)_           | Regenerate graph facts and list the notes to write                                              |
| `pnpm codemap:ack --all-edited` _(from CM-T-027)_ | Stamp the notes you edited as reviewed                                                          |
| `pnpm codemap:check` _(from CM-T-027)_            | Fail on drift and on missing, stale or orphan notes                                             |
| `pnpm codemap:build` _(from CM-T-027)_            | Regenerate `docs/graph/view/`                                                                   |
| `pnpm docs:check` _(from CM-T-027)_               | Validate the docs folder                                                                        |

**The full checks** are `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check`. A task's acceptance line "full checks pass" means all five, plus the two docs commands from CM-T-027 on.
