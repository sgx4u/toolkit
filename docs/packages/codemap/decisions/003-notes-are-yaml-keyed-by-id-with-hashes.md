---
id: CM-D-003
title: Notes are YAML keyed by node id, stamped with hashes and gated in CI
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/decisions/002-facts-come-from-ts-morph.md
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/009-notes-and-stubs.md
    - packages/codemap/tasks/010-check-command.md
    - packages/codemap/tasks/012-ack-command.md
---

<div align="center">
<h1 align="center">📒 Notes Are YAML Keyed by Id With Hashes 📒</h1>

<h3 align="center">Agents write the meaning in YAML notes tied to code by stable ids and hashes, and CI refuses stale, missing and orphaned notes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--D--003-0d9488?style=for-the-badge&labelColor=353535" alt="CM-D-003" />
    <img src="https://img.shields.io/badge/NOTES-db2777?style=for-the-badge&labelColor=353535" alt="Notes" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

What a function means for the business cannot be read from its types. It has to be written by an agent, in plain sentences, and it has to stay true when the code changes. A map full of old summaries is worse than no map, so staleness must be detectable by a machine, and the notes must be reviewable in a pull request diff.

<br />

<h2 id="decision">✅ Decision</h2>

Notes live in YAML files under `docs/graph/notes/`, one per source file, plus one per folder and one for the project. Each entry is keyed by the node id and holds `summary`, `inputs`, `outputs` and `rules`, written as short sentences with no code. Each entry carries `reviewed` hashes taken from the facts when the note was written. A note is stale when a hash differs. `codemap ack` stamps the hashes, but only for entries that changed in the git diff or that the agent names, and `codemap check` fails the pull request on drift, missing, stale and orphaned notes and on prose that looks like code.

A change to a signature is an error; a change to a body only is a warning, and a config setting can change either.

<br />

<h2 id="options">🔀 Options considered</h2>

- **YAML notes per source file** — chosen. Small diffs, two agents rarely touch the same file, and deleting a source file leaves two visible orphans in `git status`.
- **TSDoc comments in the code** — rejected. They clutter the code, folders and the project have no place for them, and it breaks the rule that the map never shows raw code.
- **One big `graph.json` that agents edit** — rejected. It is regenerated wholesale, so edits are lost, and merges conflict.
- **An LLM that writes summaries in CI** — rejected. Not deterministic, costs money on every run, and cannot be reviewed as a diff.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- CI can prove that a note exists and was reviewed against the current code. It cannot prove the note is true; the final review of a module does that.
- A lazy `ack` is the weak point. Stamping from the git diff and printing `acknowledged without edit` for named ids keeps it visible in review.
- A rename shows up as one missing id and one orphan, and `check` suggests the pair by identical body hash.
- Agents get a fixed loop at the end of every task: run `pnpm codemap`, write or fix the notes it lists, and run `pnpm codemap` again until it is green ([CM-D-006](006-two-pnpm-scripts-chain-the-subcommands.md)).
