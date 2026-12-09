---
id: invariants
type: brain-note
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🛡️ Invariants 🛡️</h1>

<h3 align="center">Rules no change may break. Each links the decision or plan that owns it.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MUST_HOLD-dc2626?style=for-the-badge&labelColor=353535" alt="Must hold" />
</p>
</div>

<br />

- **I-1** No Python in the codemap toolchain, in CI or in any output. → [CM-D-001](../packages/codemap/decisions/001-build-our-own-typescript-codemap.md)
- **I-2** Facts, notes, `graph.json` and the page never contain source code: only names, type text, hashes and one-line sentences. → [CM-D-003](../packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md)
- **I-3** `facts/` and `view/` are generated. Only `update` and `build` write them, and nobody edits them by hand. → [CM-D-003](../packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md)
- **I-4** Output is deterministic: sorted keys, no timestamps, no absolute paths, the same bytes on Windows and Linux. → [CM-D-002](../packages/codemap/decisions/002-facts-come-from-ts-morph.md)
- **I-5** `update` never deletes or overwrites a note's text. Only `ack` writes `reviewed`, and only for edited entries or ids it is given. → [CM-D-003](../packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md)
- **I-6** The page makes no network request and loads nothing from outside its own file. → [CM-D-004](../packages/codemap/decisions/004-static-cytoscape-viewer-with-precomputed-layout.md)
- **I-7** ts-morph is pinned to an exact version. → [CM-D-002](../packages/codemap/decisions/002-facts-come-from-ts-morph.md)
- **I-8** Node ids are repository-relative with `/` on every operating system. → [D-006](../decisions/006-one-map-per-repo-with-required-notes.md)
- **I-9** `check` and `docs-check` never write files. `docs-check --write` is the one exception and writes only the marked blocks of `brain/map.md`. → [CM-D-003](../packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md), [CM-D-005](../packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md)
- **I-10** The tool never calls a language model and never writes prose itself. → [CM-D-003](../packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md)
- **I-11** Agents write plans and decisions only as `proposed`; only the Owner agrees a plan or accepts a decision. → [GUIDE](../GUIDE.md#statuses)
- **I-12** The package follows the toolkit's rules: runtime `node`, `turbo boundaries`, no publish, no changeset until the Owner says, and `workspace:` and `catalog:` ranges. → [CONTRIBUTING](../../CONTRIBUTING.md)
