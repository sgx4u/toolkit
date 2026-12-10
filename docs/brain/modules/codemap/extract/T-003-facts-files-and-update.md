---
id: codemap/extract/T-003
title: "Hashes and the facts files: `codemap update`"
type: task
status: done
depends_on: [codemap/extract/T-002]
links:
    - brain/modules/codemap/extract/README.md
    - brain/modules/codemap/notes/README.md
    - brain/modules/codemap/cli/README.md
graph: []
branch: task/codemap-extract-T-003
pr: https://github.com/sgx4u/toolkit/pull/232
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">#️⃣ Hashes and the Facts files: Codemap Update #️⃣</h1>

<h3 align="center">`codemap update` writes one facts file per source file, the same bytes on every run and every machine, with hashes that notice only real changes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 1 and 3. Add the three hashes and write the facts to `facts/<path>.json`. This is the first real command: `update` regenerates facts, removes facts files whose source file is gone (facts are generated, so this is safe), and prints how many files it wrote, kept and removed.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `factsHash` (signature: parameters, props, return type, decorators, dependencies, generics), `bodyHash` (declaration tokens without comments and whitespace) and `fileHash` (all tokens of the file); each is the first 12 hex characters of SHA-256.
    - A facts writer: keys sorted, tab indented, a final newline, no timestamps, no absolute paths, and line endings normalised before hashing.
    - The `update` command, registered in the command registry, honouring `--config`. It is a subcommand only and the first step of `pnpm codemap`; there is no `codemap:update` script ([codemap/cli/D-001](../cli/README.md#d-001)).
- **Out:** Edges (codemap/extract/T-004), framework kinds (codemap/extract/T-005, codemap/extract/T-006) and notes (codemap/notes/T-001).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/` (`hash-facts`, `hash-body`, `hash-file`, `read-tokens`), `packages/codemap/src/facts/` (`to-facts-file-path`, `write-facts-file`, `remove-stale-facts`), `packages/codemap/src/utils/` (`short-hash`, `stable-json`)
- `packages/codemap/src/cli/` (`update-command`) with tests

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [✔] Running `update` twice leaves every facts file byte-identical, and a facts file for a deleted source file is removed on the next run.
- [✔] Editing a comment, blank lines or indentation changes none of the three hashes; renaming a local variable in a body changes `bodyHash` only; changing a parameter type changes `factsHash` only.
- [✔] A file with CRLF line endings and the same file with LF endings produce the same `fileHash`.
- [✔] Facts files are written under `out.facts` mirroring the source path, and a source path outside the root can never write outside `out.facts`.
- [✔] `update` exits `0` on success, `2` when the config or a tsconfig is bad, and its output names the counts.
- [✔] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [✔] Package README: `update`
- [✔] Glossary: Facts hash, Body hash (File hash added to the same entry)
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [✔] Glossary, or a decision written as `proposed`, if this task touched them (no new decision; notes D-001 accepted by the Owner in its own commit)

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Started on `task/codemap-extract-T-003`. The linked [notes D-001](../notes/README.md#d-001) was `proposed`; the Owner accepted it ("Yes, I accept"), recorded in its own commit. [extract D-001](README.md#d-001) and [cli D-001](../cli/README.md#d-001) are accepted.
- 2026-12-10 — Hashes read from tokens (`read-tokens`), with `factsHash` over the facts without `id` and `line` plus the signature tokens, and `bodyHash` over the body tokens. A trailing comma before a closing bracket is dropped, since Prettier adds or removes it on reflow.
- 2026-12-10 — Facts writer, path guard, stale-file removal and `codemap update`, registered with a lazy import so `runCli` and `--help` do not load ts-morph. Tested end to end through `runCli` on a temporary project and on the Shelf fixture.
- 2026-12-10 — Full checks pass; status set to `done`.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- `codemap update` prints `codemap update: <n> facts files, <w> written, <k> kept, <r> removed.` and writes nothing when the bytes are the same. It takes no arguments besides `--config`.
- A facts file is `{ schema, generatedBy, file, fileHash, nodes, edges }` with keys sorted at every depth; `edges` stays `[]` until extract/T-004. `generatedBy` carries no version, so an upgrade does not rewrite every file.
- `line` is a fact, so adding lines above a declaration rewrites its facts file but changes none of its hashes; notes go stale by hash, never by line.
- What each hash covers:
    - `factsHash` covers default values, decorators and every overload signature, as well as a type's whole shape, since a type has no body.
    - A class's `bodyHash` is its members, so a change inside any method also changes the class's `bodyHash` (a warning by default).
    - A const's `bodyHash` is its value.
    - A getter and setter pair hashes both bodies.
- `removeStaleFacts` deletes only `.json` files whose `generatedBy` is `@sgx4u/codemap`, and the folders it empties. A misconfigured `out.facts` such as `.` therefore cannot delete the config or `package.json`. It never follows a link, and keeps the facts folder itself.
- size-limit counts chunks loaded with `import()`, so the `runCli` and root budgets rose to 27.5 kB and 28 kB. They now include the `update` command and the zod it loads, though neither is read until `codemap update` runs. ts-morph is excluded from the measurement.
- A source file two packages include is written once, by the first package in the config.
- `read-facts-file` from the task's file list was not needed yet: `update` compares bytes. The notes tasks can add it when they read facts.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
