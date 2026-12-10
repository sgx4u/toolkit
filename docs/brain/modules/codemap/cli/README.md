---
id: codemap/cli
type: module
code:
    [
        packages/codemap/src/cli/,
        packages/codemap/src/config/,
        packages/codemap/src/init/,
    ]
graph: [dir:packages/codemap/src/cli]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">⌨️ Command Line ⌨️</h1>

<h3 align="center">The `codemap` binary: how it is configured, set up in a repository, run, and how it reports.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/SUB--MODULE-16a34a?style=for-the-badge&labelColor=353535" alt="Sub-module" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

One binary, `codemap`, with focused subcommands, and a repository that uses only two pnpm scripts built from them.

1. **Config.** A repository describes what to map in one `codemap.config.json`. A wrong value stops every command with a message that names the bad key. The shape is in the [data contract](../README.md#data-contract).
2. **Init.** `codemap init` detects the packages of a repository and writes the config and the two scripts `codemap` and `codemap:ci` to add.
3. **Exit codes.** Every command exits `0` on success, `1` when it found problems in the project, and `2` when it was called wrongly or its config is bad.
4. **Two scripts.** Agents and CI use only `pnpm codemap` (local, writes) and `pnpm codemap:ci` (CI, read-only). Each is a chain of the focused subcommands, visible in `package.json` ([D-001](#d-001)).

**Out of scope:** a watch mode, a server, and any command that calls a language model.
**Done when:** the four behaviours have passing tests, and `pnpm codemap` and `pnpm codemap:ci` run in the toolkit itself ([codemap/T-001](../T-001-dogfood-wiring.md)).

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/cli/run-cli/           runCli: help, version, dispatch, exit codes            cli/T-001
packages/codemap/src/cli/command-registry/  the command registry; each command is added here       cli/T-001, extract/T-003, notes/T-002, notes/T-004, graph/T-003, docs/T-001, docs/T-003, cli/T-003
packages/codemap/src/cli/bin/               the `codemap` bin entry, built as dist/cli.js          cli/T-001
packages/codemap/src/config/load-config/    loadConfig: read, check, fill defaults, resolve paths  cli/T-002
packages/codemap/src/config/config-schema/  the Zod schema and the JSON Schema text                cli/T-002
packages/codemap/src/config/codemap-config-error/  the error a bad config throws (exit 2)    cli/T-002
packages/codemap/scripts/build-schema.mjs   writes schema/config.json after tsdown                 cli/T-002
packages/codemap/schema/config.json         the published JSON Schema (generated, committed)       cli/T-002
packages/codemap/src/init/                  init                                                   cli/T-003
packages/codemap/package.json               the `codemap` bin, exports, scripts                    cli/T-001
```

<br />

<h2 id="rules">📏 Rules</h2>

- Subcommands are `update`, `ack`, `tasks`, `check`, `build`, `docs-check` and `init`. Only `pnpm codemap` and `pnpm codemap:ci` are scripts in a repository; the rest are advanced, through `pnpm exec codemap <subcommand>`.
- **Config paths:** `root` and `out.*` are relative to the config file's folder, each package's `path` is relative to `root` and must stay inside it, and `tsconfig`, `include` and `exclude` are relative to each package folder. `--config <path>` is relative to the working folder and may come before or after the command name. A command that needs the config calls `loadConfig` with the path it is given; a `CodemapConfigError` makes `runCli` exit `2`.
- Dependencies: `ts-morph` (pinned), `yaml`, `zod`, `cytoscape` and `cytoscape-fcose`. A new dependency goes in the `catalog:` and needs a reason in the pull request.
- The scripts, in order ([D-001](#d-001)):

| Script            | Runs, in order                                                             | Writes                                                                     | Use                                                                                |
| ----------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm codemap`    | `update` → `ack --all-edited` → `tasks` → `build` → `check` → `docs-check` | `facts/`, stubs and `reviewed` in `notes/`, generated docs blocks, `view/` | Local. Ends with the notes still to write or fix                                   |
| `pnpm codemap:ci` | `check --strict` → `docs-check` → `build --check`                          | nothing                                                                    | CI. Fails on drift, missing, stale or orphan notes, a stale view or a docs failure |

- **Agent loop:** run `pnpm codemap`, write or fix the notes it lists, and run it again until it is green. With `&&`, the chain stops at the first step that fails and exits with that step's code.
- **`ack` runs before `check`,** so a note the agent just edited is stamped in the same run and is not reported as stale.
- **`build` never blocks the local chain for notes.** It writes the view even when notes are missing or stale, so the chain reaches `check` and ends with the list of notes to write or fix. `build` still stops on a bad config ([codemap/graph/T-003](../graph/T-003-build-graph-json.md)).
- **`build --check`** is the read-only form of `build`: it computes the view in memory and fails when the committed `view/` differs, without writing.
- **Order in CI:** `check` runs before `build --check`, so when facts are out of date the report names the drift first.
- **Windows:** `&&` works in cmd, PowerShell 7 and bash. If a supported Windows shell cannot chain with `&&`, the wiring task ([codemap/T-001](../T-001-dogfood-wiring.md)) uses a small Node wrapper that runs the same steps in the same order and stops at the first failure.
- Invariants that apply here: I-1 → [product](../../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

<h3 id="d-001">⌨️ D-001 · Two pnpm scripts chain the codemap subcommands</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-10, accepted by the Owner

**Context.** The first design gave a repository five pnpm scripts, one per subcommand: `codemap:update`, `codemap:ack`, `codemap:check`, `codemap:build` and `docs:check`. An agent had to remember their order at the end of every task. On 10 December 2026 the Owner asked for fewer commands, with the steps that always run together grouped, and for the chain to stay visible in `package.json` rather than hidden inside one all-in-one CLI mode.

**Decision.** A repository has exactly two codemap pnpm scripts, and they are the only entry points agents and CI use:

```json
"codemap": "codemap update && codemap ack --all-edited && codemap tasks && codemap build && codemap check && codemap docs-check",
"codemap:ci": "codemap check --strict && codemap docs-check && codemap build --check"
```

- `pnpm codemap` is local and writes. It updates facts and note stubs, stamps the notes edited in the working tree as reviewed, refreshes the generated blocks of `docs/` (the **Next up** list and the module task tables), rebuilds `docs/graph/view`, then runs the note check and the docs check. It ends with the notes still to write or fix and exits non-zero if anything is wrong.
- `pnpm codemap:ci` is read-only. It fails on drift, missing, stale or orphan notes, a stale view, or a docs-check failure.
- The CLI keeps its focused subcommands `update`, `ack`, `tasks`, `check`, `build`, `docs-check` and `init` for debugging, reached with `pnpm exec codemap <subcommand>`. They are not pnpm scripts and do not appear in agent-facing tables. `codemap ack <id>…` stays available as the advanced way to stamp one specific note.
- The agent loop: run `pnpm codemap`, write or fix the listed notes, and run it again until it is green.

**Options.**

- **Two pnpm scripts that chain the subcommands** — chosen. Steps that always run together are grouped, the fewest commands are exposed, and reading `package.json` shows each step in order.
- **Five pnpm scripts, one per subcommand** — rejected. Agents must remember the order, and the tables get long.
- **One all-in-one CLI mode that runs every step inside the binary** — rejected. The steps would be hidden in code, and `package.json` would no longer show what runs.

**Consequences.**

- `ack --all-edited` runs before `check` in the local script, so a note edited since the last run is stamped in the same run.
- With `&&`, a failing step stops the chain. In the local script `build` comes before `check`, so `build` writes the view even when notes are missing or stale, otherwise the agent never sees the list. [codemap/graph/T-003](../graph/T-003-build-graph-json.md) changes `build` for this.
- `build --check` is new: the read-only form of `build`, added by [codemap/graph/T-003](../graph/T-003-build-graph-json.md).
- `tasks` is the third step of the local script, so the generated blocks of `docs/` are refreshed on every run. The CI script never writes; `docs-check` fails when a generated block is out of date ([codemap/docs/T-003](../docs/T-003-task-blocks.md), [codemap/docs/T-004](../docs/T-004-generated-blocks-and-lists.md)).
- `codemap init` suggests the two scripts, not five ([codemap/cli/T-003](T-003-init-command.md)).
- The wiring in CI uses `pnpm codemap:ci` ([codemap/T-001](../T-001-dogfood-wiring.md)).
- Q-003 (one `codemap` binary with subcommands) still holds: the subcommands stay; only the pnpm scripts change.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — One `codemap` command with subcommands, or two commands?** Answered by the Owner on 2026-12-10: yes; one `codemap` command with subcommands. The Owner agreed to the default on toolkit PR #216. Raised during planning on 2026-12-10. Default applied: one `codemap` bin with subcommands `update`, `ack`, `check`, `build`, `init` and `docs-check`; `tasks` was added later by [D-001](#d-001), which also makes the pnpm scripts two chains. Affects [cli/T-001](./T-001-package-skeleton.md) and [docs/T-001](../docs/T-001-frontmatter-and-ids.md).

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                               | Task                                               | Depends on                              | Status   |
| ------------------------------------------------ | -------------------------------------------------- | --------------------------------------- | -------- |
| [codemap/cli/T-001](./T-001-package-skeleton.md) | Package skeleton and the codemap command           | —                                       | 🟢 ready |
| [codemap/cli/T-002](./T-002-config-file.md)      | Config file: load, validate and publish the schema | codemap/cli/T-001                       | ⬜ todo  |
| [codemap/cli/T-003](./T-003-init-command.md)     | `init`: set a project up in one command            | codemap/notes/T-004, codemap/docs/T-005 | ⬜ todo  |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [codemap](../README.md) · [brain](../../../README.md) · [product](../../../product.md)
- Manual: [`project/codemap/`](../../../../project/codemap/README.md), which stays empty until [codemap/T-003](../T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](../T-001-dogfood-wiring.md) creates `docs/graph/`
