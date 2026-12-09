---
id: D-006
title: One map per repo, with notes required for exports, routes, components, files and folders
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/002-config-file.md
    - packages/codemap/tasks/013-graph-model.md
---

<div align="center">
<h1 align="center">🗺️ One Map per Repo With Required Notes 🗺️</h1>

<h3 align="center">A repository has a single code graph with packages as its top nodes, and a fixed set of nodes must have a note.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/D--006-0d9488?style=for-the-badge&labelColor=353535" alt="D-006" />
    <img src="https://img.shields.io/badge/SCOPE-db2777?style=for-the-badge&labelColor=353535" alt="Scope" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

R&D left two questions open: one map per package or per repository, and whether every function needs a note or only the public surface. The Owner accepted the defaults below on 2026-12-10, and this record waits for formal acceptance.

<br />

<h2 id="decision">✅ Decision</h2>

A repository has one `docs/graph/` and one map. In a monorepo the top layer shows each package as a `pkg:` node; a repository with a single package skips that layer and opens on its folders. A note is required for every exported declaration, every route, every component and page, every file and every folder. Internal helpers, constants and types that are not exported are optional. The required kinds are set in `require.summary` in the config, so a repository can raise or lower the bar.

Node ids are repository-relative paths with `/` on every operating system, so a file move is a rename.

<br />

<h2 id="options">🔀 Options considered</h2>

- **One map per repository** — chosen. Edges between packages stay visible, and there is one viewer to open.
- **One map per package** — rejected. Cross-package edges disappear and every package needs its own page.
- **A note for every function** — rejected. Busywork, and a flood of stale warnings on private helpers.
- **Notes for files and folders only** — rejected. The Owner wants inputs, outputs and rules at function level.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- Large monorepos rely on layer folding and on well-chosen `include` globs.
- Required notes grow with the public surface, not with every helper.
- Changing the required kinds later changes what `check` demands but does not touch existing notes.
