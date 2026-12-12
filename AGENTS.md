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
> **Scope.** These rules apply to every task under [`docs/brain/modules/`](docs/brain/modules/codemap/README.md): the `codemap` module, the [`verification`](docs/brain/modules/verification/README.md) module, and the verify task of each package module. A package task follows its module's Rules, [`CONTRIBUTING.md`](CONTRIBUTING.md) and the `sgx4u-package-development` skill; the "Codemap package" rules below apply to `packages/codemap` only.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Docs layout and public-safe docs](#docs-layout-and-public-safe-docs)
- [Start here](#start-here)
- [Doing the next task](#doing-the-next-task)
- [Skills](#skills)
- [Task status](#task-status)
- [Docs that travel with every task](#docs-that-travel-with-every-task)
- [When you are unsure](#when-you-are-unsure)
- [Git and pull requests](#git-and-pull-requests)
- [Project rules](#project-rules)
- [Commands](#commands)

<br />

<h2 id="docs-layout-and-public-safe-docs">🧭 Docs layout and public-safe docs</h2>

Two rules from the [Guide](./docs/GUIDE.md) decide how `docs/` is shaped and what it may contain:

- 🧭 [**Which layout?**](./docs/GUIDE.md#which-layout) — single-package or monorepo. Run its quick check when you set up docs or are unsure.
- 🛡️ [**Public-safe docs**](./docs/GUIDE.md#public-safe-docs) — `docs/` and this file with `CLAUDE.md` and `GEMINI.md` are always committed, in public repos too. No doc may contain secrets or sensitive information.

**Finding work in a monorepo:** there is one `docs/` and one list of work. Each package is a top-level module under `docs/brain/modules/<pkg>/`, with its own tasks and manual (`docs/project/<pkg>/`). The **Next up** list in [`docs/brain/README.md`](./docs/brain/README.md#next-up) covers every module. When the Owner names a package, search only that module and its sub-modules. If the work touches no module, or several, ask the Owner before picking.

<br />

<h2 id="start-here">🚪 Start here</h2>

0. **Check the decisions are accepted.** A linked decision whose status is `accepted` is final: build on it right away, and do not ask about it again. Ask the Owner only about a linked decision that is still `proposed` (listed in the task's `links`, and in [`product.md`](./docs/brain/product.md#decisions) and the module READMEs). Start a task only after the Owner has said to, naming the task or asking for the next one; never accept a decision yourself. "Do this task" is not acceptance. If a linked decision is still `proposed`, stop before you create the branch, list the decision ids, and ask the Owner to accept them. Change a decision's status only when the Owner names it, or says to accept every decision of that task, and record it in its own commit that quotes the Owner's words; all other `proposed` decisions stay `proposed`.
1. Read [`docs/brain/README.md`](./docs/brain/README.md): the reading order, the rules, and the **Next up** list.
2. Read [`docs/brain/product.md`](./docs/brain/product.md): what the product is, its invariants, the main flows and the repo-wide decisions.
3. Do not read the whole codebase or the human manual in `docs/project/`. Zoom in only through the links the brain, the module README, the task and the graph notes give you.
4. Use the words in [`docs/glossary.md`](./docs/glossary.md) exactly.
5. Never break an [invariant](./docs/brain/product.md#invariants).

<br />

<h2 id="doing-the-next-task">🎯 Doing the next task</h2>

When the Owner says "do the next task", "continue", "pick up the next ticket" or similar:

1. **Check what is in flight.** Run `git fetch`, then look for open pull requests (`gh pr list --state open`) and remote `task/*` branches. A task named by one of them belongs to someone else.
2. **Pick.** Follow [the next-task rule](./docs/brain/README.md#next-task-rule): the lowest-numbered `todo` task whose `depends_on` tasks are all `done` on `develop`, searching modules in the order [`docs/brain/README.md`](./docs/brain/README.md#modules) lists them, and skipping any task with an open pull request or an existing branch. If the Owner named a module, search only it; if the Owner named a task, take it only if it is ready. If nothing is ready, stop and report what blocks each task. A task whose linked decisions are still `proposed` is not ready until the Owner accepts them.
3. **Branch.** Create `task/<module path with - for />-T-nnn` from `develop`, such as `task/bookmarks-tags-T-001`.
4. **Mark it started** on the task branch: `branch`, `updated` and the first progress line. Leave `status: todo`; the branch itself shows that work is in progress.
5. **Load context** the brain's way: the module README, the task, its `links`, its `graph` notes, then only the source files those point at.
6. **Build** exactly the task's scope and files. Write the tests first where you can. Anything outside scope becomes a new `todo` task file in the right module (the next free number), not extra code. A task that turns out bigger than one session is split into tasks of its own.
7. **Prove it.** Tick each acceptance box only when a test or check proves it, as `- [✔]` (U+2714), never `- [x]`. Add a progress line per meaningful step.
8. **Update the docs** listed in the next sections.
9. **Check.** The full checks must pass (see [Commands](#commands)). From [codemap/T-001](./docs/brain/modules/codemap/T-001-dogfood-wiring.md) on that includes `pnpm codemap`, which ends with the notes and docs checks; before then, run `pnpm exec prettier --check docs AGENTS.md CLAUDE.md GEMINI.md` and read every link and id you touched.
10. **Hand back.** Before you open the pull request, set `status: done` and tick every proven acceptance box, fill `pr`, update the module README if its goal, rules or decisions changed, refresh the generated blocks with `pnpm codemap` (from codemap/T-001 on; before then leave them and say so in the pull request), and push. Then open a ready-for-review pull request, so the task is `done` on `develop` exactly when it merges. Then stop and report: the task id, the PR link, and whether checks passed.

Work one task per session unless the Owner asks for more.

<br />

<h2 id="skills">🧰 Skills</h2>

You have many skills; check them before each step and use every one that fits. Always use implementing-a-spec to work a brain task, and run reviewing-code before opening the PR. If a skill named here is not available in your session, tell the Owner before you start, and say in the pull request which steps you did by hand.

<br />

<h2 id="task-status">🚦 Task status</h2>

You own the status of your task. Nobody else updates it.

On `develop`, a task is `todo`, `done` or `cancelled`. `in-progress` and `in-review` are not statuses in a task file; they describe work in flight, which shows from the `task/<module>-T-nnn` branch and the open pull request.

| Status      | Set when                                                            | Set by                              |
| ----------- | ------------------------------------------------------------------- | ----------------------------------- |
| `todo`      | The task is written, or its pull request was closed without merging | Whoever writes it                   |
| `done`      | In the task's own pull request, before it is opened                 | The agent doing the task            |
| `cancelled` | The Owner drops the task                                            | Any agent, on the Owner's word only |

| In flight   | Shows from                                              |
| ----------- | ------------------------------------------------------- |
| in progress | A `task/<module>-T-nnn` branch with no pull request yet |
| in review   | The task's open pull request                            |

The task file's frontmatter is the source of truth. The **Next up** list and every module's task table are generated from it by `pnpm codemap`, between `BEGIN GENERATED` and `END GENERATED` markers. **Never edit a generated block by hand, and never keep a board by hand.** A project that has no generator yet leaves the blocks alone; say so in the pull request.

<br />

<h2 id="docs-that-travel-with-every-task">📝 Docs that travel with every task</h2>

Every task's pull request carries its own doc updates. Skip an item only when the task did not touch it.

- **Task file:** status, `pr`, ticked acceptance boxes, progress lines, a **Handoff** note for anything surprising, and `graph` ids for the nodes it created or changed.
- **Module README:** **Goal**, **Code** and **Rules**, if what you built changed them.
- **Generated blocks:** run `pnpm codemap` (from codemap/T-001 on). Commit what it writes; never edit it. Before then the **Next up** list can be stale; the task files are the truth, so apply the next-task rule to them.
- **Graph notes (from codemap/T-001 on; skip before then):** run `pnpm codemap`, write or fix only the notes it lists at the end, then run `pnpm codemap` again until it is green. Never edit `docs/graph/facts/` or `docs/graph/view/`. The rules are in the codemap module's [data contract](./docs/brain/modules/codemap/README.md#data-contract), and in `docs/graph/README.md` once codemap/T-001 creates it.
- **Manual:** if a reader of `docs/project/` would now be misled (a flow, a rule, a command, a config value, the architecture), update that chapter in its friendly voice.
- **Glossary:** add any new term.
- **Decisions:** a new decision is a section of the module README (or `product.md` when repo-wide). Write it `proposed`, unless the Owner already agreed to it in the conversation: then write it `accepted`, with the date and a short quote of the Owner's words on its status line. Never edit an accepted decision; supersede it.
- **Goal changes:** never change a module's Goal behaviour on your own. If building shows it is wrong, raise an open question.
- **Who accepts:** only the Owner moves a decision out of `proposed`. Never accept or mark one approved yourself; if the Owner's words are unclear, ask.
- **Invariants:** add a line to [`product.md`](./docs/brain/product.md#invariants) when an accepted decision creates a hard rule.
- **Public-safe:** before every commit that touches docs, check the changed lines against the [Guide's list](./docs/GUIDE.md#public-safe-docs). No secrets, no sensitive information.

All markdown follows [`docs/GUIDE.md`](./docs/GUIDE.md): the centred header with icons, badges, `h2` ids, generous spacing.

<br />

<h2 id="when-you-are-unsure">❓ When you are unsure</h2>

- Do not make product decisions. Add a question to the **Open questions** of the module README (or of `product.md` when repo-wide) with the next `Q-` id, apply the safest default, say so in the pull request and the task's **Handoff**, and keep going.
- If the task cannot be finished without the answer, leave it `todo`, push the branch, and report the blocker instead of guessing.

<br />

<h2 id="git-and-pull-requests">🌿 Git and pull requests</h2>

- Branch from `develop` as `task/<module path with - for />-T-nnn`. One task per branch and per pull request.
- **Never push to `develop`, `production`, `beta` or any shared branch.** Everything arrives through a pull request.
- **Never force-push**, never rewrite pushed history, never merge your own pull request.
- Open pull requests **ready for review, never as drafts.**
- Title: what changed for the project, in plain words. The body names the task id in its first sentence, explains the constraint, the mechanism and the rejected alternative in prose, and lists the commands that ran with their results.
- Commit messages: imperative Conventional Commit subject, then a short prose body. Footer `Refs: <module path>/T-nnn`.
- Never commit secrets, env files, real keys or connection strings.
- Fill in `.github/PULL_REQUEST_TEMPLATE.md` for every pull request.
- `docs/` and the root `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` are committed in every repo, public ones included. Before every commit that touches them, check the changed lines against [Public-safe docs](./docs/GUIDE.md#public-safe-docs).

<br />

<h2 id="project-rules">📏 Project rules</h2>

**Docs standard**

- Docs follow [`docs/GUIDE.md`](docs/GUIDE.md). Every file is formatted with the toolkit's root Prettier preset (`@sgx4u/prettier-config`: width 80, double quotes). `docs/` has no Prettier or EditorConfig file of its own. Run Prettier on the files you touch before every commit.
- A monorepo keeps one root `docs/`. Repo-wide parts (README home, Guide, glossary, `brain/README.md`, `brain/product.md`, `graph/`) live at the root of `docs/`; each package is a top-level module under `docs/brain/modules/<pkg>/` with its own sub-modules, tasks and decisions, and its manual in `docs/project/<pkg>/`. Ids are scoped to the module path, such as `codemap/cli/T-001`.
- The [data contract](docs/brain/modules/codemap/README.md#data-contract) is the format of facts, notes, ids, hashes and `graph.json`. Do not invent a second format; if it is wrong, raise an open question.
- Decisions are `proposed` until the Owner accepts them. Start no task before the Owner has accepted the decisions it relies on, as under [Start here](#start-here).

**Codemap package (`packages/codemap`)**

- Pure TypeScript; no Python anywhere. Runtime `node`, ESM and CommonJS, built with tsdown, tested with Vitest at the package's coverage thresholds.
- The tool never writes prose, never calls a language model, never puts source code in facts, notes or the view, and the page never makes a network request ([invariants](docs/brain/product.md#invariants)).
- Output must be deterministic and identical on Windows and Linux: sorted keys, no timestamps, no absolute paths, `/` in ids and paths, line endings normalised before hashing. The Owner runs the tasks on Windows, so scripts and tests must not rely on a Unix shell.
- Pin `ts-morph` to an exact version. Add any other dependency to the `catalog:` in `pnpm-workspace.yaml`, with a reason in the pull request.

**Toolkit conventions that apply to every package** (details in [`CONTRIBUTING.md`](CONTRIBUTING.md) and the root [`README.md`](README.md))

- TypeScript strict, ESM source with relative `.js` specifiers, `import type` for types, `Type[]` for arrays, and top-down function declarations (the exported function first, then its callees in call order).
- One folder per function inside its area folder: `<name>.ts`, `<name>.type.ts` for public types, `<name>.test.ts`, and `<name>.md` for functions exported from `src/index.ts`. No `internal/` folder; shared code goes in `utils`, `constants` or `data` only when two functions use it ([codemap Q-001](docs/brain/modules/codemap/README.md#open-questions)).
- A runtime dependency on another toolkit package is `workspace:^`, a dev tool is `workspace:*`, a third-party version is `catalog:`. `turbo boundaries` must pass.
- **Do not publish, tag, add a changeset or edit `release.yml`.** Changesets start with the first public release, and the Owner publishes `0.1.0` from a laptop.
- Do not touch other packages. A change outside `packages/codemap`, `docs/` and the files a task lists belongs in its own task.
- Fill in `.github/PULL_REQUEST_TEMPLATE.md` for every pull request, and write the commit bodies and the description in prose, as the repository's merged pull requests do.

<br />

<h2 id="commands">⌨️ Commands</h2>

Run from the repository root. They work in PowerShell, cmd and bash.

| Command                                  | Use                                                                                                                                                                                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                           | Install dependencies                                                                                                                                                                                                                           |
| `pnpm lint`                              | Package lint tasks, then `pnpm lint:repo` (root ESLint, Prettier over every file, boundaries, sherif, link check, package rules)                                                                                                               |
| `pnpm typecheck`                         | Package type checks, then the generator                                                                                                                                                                                                        |
| `pnpm test`                              | Every package's tests, then the script tests                                                                                                                                                                                                   |
| `pnpm build`                             | Build every package                                                                                                                                                                                                                            |
| `pnpm check`                             | Everything CI runs: lint, typecheck, test, then `check:package` (publint, attw, size limits) and the pack check                                                                                                                                |
| `pnpm verify:package <name>`             | The automatic checks of the [verification checklist](./docs/brain/modules/verification/README.md#checklist) on one package, with its coverage threshold and size headroom; every package without a name. `--fuzz` adds two large property runs |
| `pnpm browser:smoke <name>`              | Builds a package and calls each entry in headless Chrome, from the list in `scripts/browser-smoke.json`; every listed package without a name, and a skip without Chrome                                                                        |
| `pnpm exec turbo gen package`            | The package generator (used once, by codemap/cli/T-001)                                                                                                                                                                                        |
| `pnpm exec prettier --check <paths>`     | Formatting; `pnpm lint` runs it on the whole repository                                                                                                                                                                                        |
| `pnpm codemap` _(from codemap/T-001)_    | Local, writes: runs `update`, `ack --all-edited`, `tasks`, `build`, `check`, then `docs-check`, in that order. Refreshes the generated docs blocks and ends with the notes still to write or fix                                               |
| `pnpm codemap:ci` _(from codemap/T-001)_ | CI, read-only: runs `check --strict`, `docs-check`, then `build --check`. Fails on drift, missing, stale or orphan notes, a stale view, a stale generated block or a docs failure                                                              |

**The full checks** are `pnpm check`, which chains lint, typecheck, test and the package checks. A task's acceptance line "full checks pass" means `pnpm check` passes, plus `pnpm codemap` from codemap/T-001 on. The root `pnpm lint`, `pnpm typecheck` and `pnpm test` already cover the codemap package's own lint, type check and tests.
