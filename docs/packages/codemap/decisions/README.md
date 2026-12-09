<div align="center">
<h1 align="center">⚖️ Codemap Decisions ⚖️</h1>

<h3 align="center">One file per choice that shapes the codemap package: what was chosen, what lost, and what it changes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/WHY_LOG-7c3aed?style=for-the-badge&labelColor=353535" alt="Why log" />
    <img src="https://img.shields.io/badge/HISTORY-16a34a?style=for-the-badge&labelColor=353535" alt="History" />
</p>
</div>

<br />

> [!NOTE]
> **Package-only.** These decisions concern `@sgx4u/codemap` alone, so they live in `docs/packages/codemap/decisions/` and their ids carry the `CM-` prefix. Repo-wide decisions live in [`docs/decisions/`](../../../decisions/README.md).
>
> **How to use this folder:** copy [`_template.md`](_template.md) to the next number, fill it in, and add a row below. Record only choices that would be expensive to reverse or that someone would otherwise question later.

<br />

<h2 id="index">🗂️ Index</h2>

| ID                                                                 | Decision                                                                        | Status      | Decided |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ----------- | ------- |
| [CM-D-001](001-build-our-own-typescript-codemap.md)                | Build our own TypeScript codemap instead of using or forking Graphify           | ⬜ proposed | —       |
| [CM-D-002](002-facts-come-from-ts-morph.md)                        | Facts come from ts-morph, pinned to version 28                                  | ⬜ proposed | —       |
| [CM-D-003](003-notes-are-yaml-keyed-by-id-with-hashes.md)          | Notes are YAML keyed by node id, stamped with hashes and gated in CI            | ⬜ proposed | —       |
| [CM-D-004](004-static-cytoscape-viewer-with-precomputed-layout.md) | The viewer is a static Cytoscape.js page with precomputed layout and no network | ⬜ proposed | —       |
| [CM-D-005](005-docs-check-lives-in-the-codemap-package.md)         | docs-check lives in the same package as codemap                                 | ⬜ proposed | —       |
| [CM-D-006](006-two-pnpm-scripts-chain-the-subcommands.md)          | Two pnpm scripts, `codemap` and `codemap:ci`, chain the codemap subcommands     | ⬜ proposed | —       |
| [CM-D-006](006-two-pnpm-scripts-chain-the-subcommands.md)          | Two pnpm scripts, `codemap` and `codemap:ci`, chain the codemap subcommands     | ⬜ proposed | —       |

<br />

<h2 id="rules">📏 Rules</h2>

- A decision starts as `proposed` and becomes `accepted` when the Owner agrees. Agents may write a decision only as `proposed`; only the Owner accepts it.
- An accepted decision is never rewritten. When a choice changes, write a new decision with `supersedes: [CM-D-xxx]`, and set `status: superseded` and `superseded_by` on the old one.
- Plans, tasks and manual chapters link to decisions; they do not repeat the reasoning.
