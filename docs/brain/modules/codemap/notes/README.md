---
id: codemap/notes
type: module
code: [packages/codemap/src/notes/, packages/codemap/src/check/]
graph: [dir:packages/codemap/src/notes]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🗒️ Notes 🗒️</h1>

<h3 align="center">The words agents write about each node, and the checks that keep them honest.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/SUB--MODULE-16a34a?style=for-the-badge&labelColor=353535" alt="Sub-module" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Agents write meaning, the tool checks that it is there and current. The tool never calls a language model and never writes prose itself.

1. **Notes.** Agents write notes in YAML, one file per source file plus one per folder and one for the project. `update` creates a stub for every node that needs a note, never overwrites or deletes a note's text, and lists what is missing, stale and orphaned.
2. **Check.** `codemap check` exits `1` when facts differ from the code, or a note is missing, stale (signature changes are errors, body-only changes are warnings) or orphaned, and names each id and reason. It suggests a rename when a missing id and an orphan share a body hash.
3. **Prose.** A note is one sentence per field, at most 140 characters, with no code-looking text. `check` rejects anything else.
4. **Ack.** `codemap ack --all-edited` stamps the reviewed hashes only on notes that changed in the git diff, and never on an empty summary.

**Out of scope:** judging whether a note is true (the final review of a module does that), and editing notes from the page.
**Done when:** each behaviour has a passing test on the fixture project and its notes.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/notes/  notes files, stubs, classify, stamp reviewed          notes/T-001, notes/T-004
packages/codemap/src/check/  drift, missing, stale, orphan, prose, view            notes/T-002, notes/T-003, graph/T-003
packages/codemap/test/fixtures/shelf-notes/  the fixture with notes, in good and bad states   notes/T-001
```

<br />

<h2 id="rules">📏 Rules</h2>

- `update` never deletes or overwrites a note's text. Only `ack` writes `reviewed`, and only for edited entries or ids it is given (I-5).
- The tool never calls a language model and never writes prose itself (I-10).
- `check` never writes files (I-9).
- A note is **missing** when its entry is absent or its `summary` is empty, **stale** when a `reviewed` hash differs from the facts, and **orphan** when its id no longer exists. Folder and project notes are never stale, only missing, and a note with no `reviewed` hashes is not stale either. The formats are in the [data contract](../README.md#data-contract).
- `update` adds a stub by inserting text at its place in id order, so an agent's lines, comments and key order stay byte for byte.
- Invariants that apply here: I-5, I-9, I-10 → [product](../../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

<h3 id="d-001">📒 D-001 · Notes are YAML keyed by node id, stamped with hashes and gated in CI</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-10, accepted by the Owner: "Yes, I accept"

**Context.** What a function means for the business cannot be read from its types. It has to be written by an agent, in plain sentences, and it has to stay true when the code changes. A map full of old summaries is worse than no map, so staleness must be detectable by a machine, and the notes must be reviewable in a pull request diff.

**Decision.** Notes live in YAML files under `docs/graph/notes/`, one per source file, plus one per folder and one for the project. Each entry is keyed by the node id and holds `summary`, `inputs`, `outputs` and `rules`, written as short sentences with no code. Each entry carries `reviewed` hashes taken from the facts when the note was written. A note is stale when a hash differs. `codemap ack` stamps the hashes, but only for entries that changed in the git diff or that the agent names, and `codemap check` fails the pull request on drift, missing, stale and orphaned notes and on prose that looks like code.

A change to a signature is an error; a change to a body only is a warning, and a config setting can change either.

**Options.**

- **YAML notes per source file** — chosen. Small diffs, two agents rarely touch the same file, and deleting a source file leaves two visible orphans in `git status`.
- **TSDoc comments in the code** — rejected. They clutter the code, folders and the project have no place for them, and it breaks the rule that the map never shows raw code.
- **One big `graph.json` that agents edit** — rejected. It is regenerated wholesale, so edits are lost, and merges conflict.
- **An LLM that writes summaries in CI** — rejected. Not deterministic, costs money on every run, and cannot be reviewed as a diff.

**Consequences.**

- CI can prove that a note exists and was reviewed against the current code. It cannot prove the note is true; the final review of a module does that.
- A lazy `ack` is the weak point. Stamping from the git diff and printing `acknowledged without edit` for named ids keeps it visible in review.
- A rename shows up as one missing id and one orphan, and `check` suggests the pair by identical body hash.
- Agents get a fixed loop at the end of every task: run `pnpm codemap`, write or fix the notes it lists, and run `pnpm codemap` again until it is green ([codemap/cli/D-001](../cli/README.md#d-001)).

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — When only a file's overall hash changed, is that an error or a warning?** Answered by the Owner on 2026-12-10: yes; a stale file note is a warning, following the `staleness.body` setting. The Owner agreed to the default on toolkit PR #216. Raised during planning on 2026-12-10. A file note describes the whole file, so any change inside it changes its hash; treating that as an error would fail on every edit. Affects [notes/T-002](./T-002-check-command.md).

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                | Task                                      | Depends on            | Status  |
| ------------------------------------------------- | ----------------------------------------- | --------------------- | ------- |
| [codemap/notes/T-001](./T-001-notes-and-stubs.md) | Notes files and stubs in `update`         | codemap/extract/T-003 | ⬜ todo |
| [codemap/notes/T-002](./T-002-check-command.md)   | `check`: drift, missing, stale and orphan | codemap/notes/T-001   | ⬜ todo |
| [codemap/notes/T-003](./T-003-prose-rules.md)     | Prose rules for notes                     | codemap/notes/T-002   | ⬜ todo |
| [codemap/notes/T-004](./T-004-ack-command.md)     | `ack`: stamp reviewed notes               | codemap/notes/T-002   | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [codemap](../README.md) · [brain](../../../README.md) · [product](../../../product.md)
- Manual: [`project/codemap/`](../../../../project/codemap/README.md), which stays empty until [codemap/T-003](../T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](../T-001-dogfood-wiring.md) creates `docs/graph/`
