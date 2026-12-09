---
id: CM-T-001
title: Package skeleton and the codemap command
type: task
status: todo
plan: CM-P-001
depends_on: []
links:
    - packages/codemap/decisions/001-build-our-own-typescript-codemap.md
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - brain/areas/codemap.md
    - brain/open-questions.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📦 Package Skeleton and the Codemap Command 📦</h1>

<h3 align="center">A new `@sgx4u/codemap` package that builds, is tested in CI, and answers `codemap --help` and `codemap --version`.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--001-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-001" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Create `packages/codemap` with the toolkit generator, so the package exists, builds as ESM and CommonJS, ships a `codemap` command and passes every toolkit check. The command is only a shell in this task: it parses the first argument, dispatches to a registry of commands that later tasks fill, prints help and version, and returns an exit code instead of calling `process.exit` inside library code. Commands use the exit codes of plan behaviour 25.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The package from `pnpm exec turbo gen package` (name `codemap`, kind `regular`, runtime `node`, owner `sgx4u`), and the `runtime:node` boundary tag.
    - A `bin` entry named `codemap`, built by tsdown with a shebang, and a small public `runCli` function that the bin calls with injected `argv` and output streams.
    - A command registry: a command is a name, a one-line description and a function. `--help` lists the registered commands and `--version` prints the package version.
    - The source layout settled in [Q-001](../../../brain/open-questions.md#answered).
    - A short package README that says the package is under construction, and one line in the root `README.md` package list.
- **Out:** Every real command (CM-T-005 and later) and the config file (CM-T-002).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/package.json`, `tsconfig.json`, `tsdown.config.ts`, `vitest.config.ts`, `eslint.config.js`, `turbo.json`, `size-limit.config.js` (adapted for a command line package)
- `packages/codemap/README.md`
- `packages/codemap/src/index.ts` and the `runCli` folder under `packages/codemap/src/cli/`
- `packages/codemap/src/cli/` for the bin entry and the command registry, each with a test
- `README.md` (root package list), `pnpm-lock.yaml`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `node packages/codemap/dist/cli.js --version` prints the version from `package.json` and exits `0`.
- [ ] `--help` prints usage and the registered commands and exits `0`; an unknown command prints usage to standard error and exits `2`; no command behaves like `--help`.
- [ ] `runCli` never calls `process.exit` and never reads `process` directly; tests pass fake `argv` and output streams.
- [ ] `turbo boundaries` accepts the package as `runtime:node`, and `pnpm check` runs `publint` and `attw` on it without errors.
- [ ] The package declares `engines.node` `>=22.12` and is published as `@sgx4u/codemap` with `publishConfig.access` public.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] `docs/brain/areas/codemap.md` code paths, from planned to real
- [ ] Root `README.md` package list
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
