<div align="center">
<h1 align="center">📘 The Toolkit Manuals 📘</h1>

<h3 align="center">One manual per package, each a numbered series you read in order.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/START_HERE-2563eb?style=for-the-badge&labelColor=353535" alt="Start here" />
    <img src="https://img.shields.io/badge/4_PACKAGE_MANUALS-16a34a?style=for-the-badge&labelColor=353535" alt="4 package manuals" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this folder:** keep the list of package manuals in step with the folders. The manual describes each package **as it is**; the task files in [`brain/modules/`](../brain/README.md) hold each module's plan.

<br />

<h2 id="welcome">👋 Welcome</h2>

The toolkit is a monorepo of small typed packages. Each library under `packages/` gets its own manual in `project/<pkg>/`, written for a newcomer in plain words. The package READMEs have the install steps and the function lists, and [CONTRIBUTING.md](../../CONTRIBUTING.md) has the rules for contributors.

<br />

<h2 id="repository">🏗️ The repository</h2>

Read these first if you will change or release anything; they cover what no single package owns.

1. [The repository](./01-the-repository.md) — the layout, the runtimes and boundaries, the toolchain, hooks, the package generator and dependency updates.
2. [Checks and CI](./02-checks-and-ci.md) — the local checks, the CI jobs and which ones block a merge, and the security and protected-files workflows.
3. [Branches and releases](./03-branches-and-releases.md) — the branch model, versions, how a release publishes, and the GitHub settings the workflows rely on.

<br />

<h2 id="package-manuals">📦 Package manuals</h2>

- [`@sgx4u/array`](./array/README.md) — Immutable array helpers for everyday data work.
- [`@sgx4u/boolean`](./boolean/README.md) — Reads a boolean from text, writes one as a word, and answers questions about lists of booleans and predicates.
- [`@sgx4u/chunk`](./chunk/README.md) — Splits text and Markdown into chunks that fit a token limit, and cuts a Markdown document down to one.
- [`@sgx4u/contrast`](./contrast/README.md) — Reads CSS colors, measures the WCAG 2.2 contrast of two colors, checks it against the AA and AAA thresholds, and finds the nearest color that passes.

<br />

<h2 id="after-the-manual">🔭 After the manual</h2>

- The [glossary](../glossary.md) defines every word with a special meaning.
- The [brain](../brain/README.md#next-up) shows what is being built now and what comes next.
