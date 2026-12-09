---
id: CM-D-006
title: Two pnpm scripts chain the codemap subcommands
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/015-build-graph-json.md
    - packages/codemap/tasks/027-dogfood-wiring.md
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - brain/areas/codemap.md
---

<div align="center">
<h1 align="center">⌨️ Two pnpm Scripts Chain the Codemap Subcommands ⌨️</h1>

<h3 align="center">Agents and CI use only `pnpm codemap` and `pnpm codemap:ci`, and each script chains the focused subcommands in the open.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--D--006-0d9488?style=for-the-badge&labelColor=353535" alt="CM-D-006" />
    <img src="https://img.shields.io/badge/COMMANDS-db2777?style=for-the-badge&labelColor=353535" alt="Commands" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

The plan first gave a repository five pnpm scripts, one per subcommand: `codemap:update`, `codemap:ack`, `codemap:check`, `codemap:build` and `docs:check`. An agent had to remember their order at the end of every task. On 10 December 2026 the Owner asked for fewer commands, with the steps that always run together grouped, and for the chain to stay visible in `package.json` rather than hidden inside one all-in-one CLI mode.

<br />

<h2 id="decision">✅ Decision</h2>

A repository has exactly two codemap pnpm scripts, and they are the only entry points agents and CI use:

```json
"codemap": "codemap update && codemap ack --all-edited && codemap build && codemap check && codemap docs-check",
"codemap:ci": "codemap check --strict && codemap docs-check && codemap build --check"
```

- `pnpm codemap` is local and writes. It updates facts and note stubs, stamps the notes edited in the working tree as reviewed, rebuilds `docs/graph/view`, then runs the note check and the docs check. It ends with the notes still to write or fix and exits non-zero if anything is wrong.
- `pnpm codemap:ci` is read-only. It fails on drift, missing, stale or orphan notes, a stale view, or a docs-check failure.
- The CLI keeps its focused subcommands `update`, `ack`, `check`, `build`, `docs-check` and `init` for debugging, reached with `pnpm exec codemap <subcommand>`. They are not pnpm scripts and do not appear in agent-facing tables. `codemap ack <id>…` stays available as the advanced way to stamp one specific note.
- The agent loop: run `pnpm codemap`, write or fix the listed notes, and run it again until it is green.

<br />

<h2 id="options">🔀 Options considered</h2>

- **Two pnpm scripts that chain the subcommands** — chosen. Steps that always run together are grouped, the fewest commands are exposed, and reading `package.json` shows each step in order.
- **Five pnpm scripts, one per subcommand** — rejected. Agents must remember the order, and the tables get long.
- **One all-in-one CLI mode that runs every step inside the binary** — rejected. The steps would be hidden in code, and `package.json` would no longer show what runs.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- `ack --all-edited` runs before `check` in the local script, so a note edited since the last run is stamped in the same run.
- With `&&`, a failing step stops the chain. In the local script `build` comes before `check`, so `build` writes the view even when notes are missing or stale, otherwise the agent never sees the list. [CM-T-015](../tasks/015-build-graph-json.md) changes `build` for this.
- `build --check` is new: the read-only form of `build`, added by [CM-T-015](../tasks/015-build-graph-json.md).
- Neither script regenerates `brain/map.md`. That stays the advanced `codemap docs-check --write`.
- `codemap init` suggests the two scripts, not five ([CM-T-025](../tasks/025-init-command.md)).
- The wiring in CI uses `pnpm codemap:ci` ([CM-T-027](../tasks/027-dogfood-wiring.md)).
- Q-003 (one `codemap` binary with subcommands) still holds: the subcommands stay; only the pnpm scripts change.
