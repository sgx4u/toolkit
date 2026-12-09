---
id: codemap/cli/T-001
title: Package skeleton and the codemap command
type: task
status: todo
depends_on: []
links:
    - brain/modules/codemap/cli/README.md
    - brain/modules/codemap/README.md
    - brain/modules/codemap/docs/README.md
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
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_CLI-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/cli" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Create `packages/codemap` with the toolkit generator, so the package exists, builds as ESM and CommonJS, ships a `codemap` command and passes every toolkit check. The command is only a shell in this task: it parses the first argument, dispatches to a registry of commands that later tasks fill, prints help and version, and returns an exit code instead of calling `process.exit` inside library code. Commands use the exit codes of [codemap/cli Goal](README.md#goal) 3.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The package from `pnpm exec turbo gen package` (name `codemap`, kind `regular`, runtime `node`, owner `sgx4u`), and the `runtime:node` boundary tag.
    - A `bin` entry named `codemap`, built by tsdown with a shebang, and a small public `runCli` function that the bin calls with injected `argv` and output streams.
    - A command registry: a command is a name, a one-line description and a function. `--help` lists the registered commands and `--version` prints the package version.
    - The source layout settled in [codemap/Q-001](../README.md#open-questions).
    - A short package README that says the package is under construction, and one line in the root `README.md` package list.
- **Out:** Every real command (codemap/extract/T-003 and later) and the config file (codemap/cli/T-002).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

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
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section (planned paths become real ones)
- [ ] Root `README.md` package list
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
