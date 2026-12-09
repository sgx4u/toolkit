---
id: CM-D-005
title: docs-check lives in the same package as codemap
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/021-docs-check-frontmatter.md
    - brain/areas/codemap.md
---

<div align="center">
<h1 align="center">🧾 Docs Check Lives in the Codemap Package 🧾</h1>

<h3 align="center">The command that validates the docs folder is the second command of `@sgx4u/codemap`, not a package of its own.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--D--005-0d9488?style=for-the-badge&labelColor=353535" alt="CM-D-005" />
    <img src="https://img.shields.io/badge/DOCS-db2777?style=for-the-badge&labelColor=353535" alt="Docs" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

The permanent docs standard needs a checker: frontmatter and ids, references between plans, decisions and tasks, the task board, the plan and decision indexes, the manual's reading list, relative links, and a brain map generated from the references. The docs template already describes `pnpm docs:check` as "the second command of `@sgx4u/codemap`". The checker also needs the code graph: a task's `graph` ids must exist in the facts and notes.

<br />

<h2 id="decision">✅ Decision</h2>

Ship the checker as `codemap docs-check` inside `@sgx4u/codemap`, reached in a project through the two pnpm scripts `codemap` and `codemap:ci` (see [CM-D-006](006-two-pnpm-scripts-chain-the-subcommands.md)). It shares the config location, the YAML and frontmatter parsing and the graph ids with the code graph commands, and it loads neither ts-morph nor Cytoscape, so checking a docs-only folder stays fast. If it grows a different release rhythm, a later decision can split it into its own package.

<br />

<h2 id="options">🔀 Options considered</h2>

- **The same package** — chosen. One install gives both commands, and the cross-check against graph ids needs the graph code anyway.
- **A separate `@sgx4u/docs-check` package** — rejected for now. A second package, config and release for a few thousand lines, with a dependency back on the first.
- **A script copied into each repository** — rejected. Copies drift, which is the problem the docs standard exists to prevent.
- **A Python or shell script like some earlier docs checks** — rejected. No Python (see [CM-D-001](001-build-our-own-typescript-codemap.md)), and shell does not run the same on Windows.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- The package has two audiences, and its README must explain both without mixing them.
- Both commands move on one version number.
- `docs-check` must lazy-load: [CM-T-021](../tasks/021-docs-check-frontmatter.md) tests that it never imports ts-morph.
