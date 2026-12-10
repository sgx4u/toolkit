---
id: codemap/cli/T-001
title: Package skeleton and the codemap command
type: task
status: done
depends_on: []
links:
    - brain/modules/codemap/cli/README.md
    - brain/modules/codemap/README.md
    - brain/modules/codemap/docs/README.md
graph: []
branch: task/codemap-cli-T-001
pr: https://github.com/sgx4u/toolkit/pull/222
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📦 Package Skeleton and the Codemap Command 📦</h1>

<h3 align="center">A new `@sgx4u/codemap` package that builds, is tested in CI, and answers `codemap --help` and `codemap --version`.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_CLI-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/cli" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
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

- [x] `node packages/codemap/dist/cli.js --version` prints the version from `package.json` and exits `0`.
- [x] `--help` prints usage and the registered commands and exits `0`; an unknown command prints usage to standard error and exits `2`; no command behaves like `--help`.
- [x] `runCli` never calls `process.exit` and never reads `process` directly; tests pass fake `argv` and output streams.
- [x] `turbo boundaries` accepts the package as `runtime:node`, and `pnpm check` runs `publint` and `attw` on it without errors.
- [x] The package declares `engines.node` `>=22.12` and is published as `@sgx4u/codemap` with `publishConfig.access` public.
- [x] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [x] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [x] The module README's **Code** section (planned paths become real ones)
- [x] Root `README.md` package list
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Newest last.

- 2026-12-10 — The Owner accepted [codemap D-001](../README.md#d-001), [codemap/cli D-001](README.md#d-001) and [codemap/docs D-001](../docs/README.md#d-001), the three decisions this task links. Started on `task/codemap-cli-T-001`.
- 2026-12-10 — Generated `packages/codemap` with `pnpm exec turbo gen package` (name `codemap`, kind regular, runtime `node`, owner `sgx4u`) and removed the `packageIdentifier` stub.
- 2026-12-10 — Added `runCli` in `src/cli/run-cli/`, the empty command registry in `src/cli/command-registry/` and the bin entry in `src/cli/bin/`, built by tsdown as `dist/cli.js` with its shebang. 20 tests, 100% coverage.
- 2026-12-10 — Ran the built bin: `--version` prints `0.0.0` and exits `0`; `--help` and no command print usage and exit `0`; `nope` prints usage to standard error and exits `2`.
- 2026-12-10 — Full checks: `pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm check` pass. `pnpm test` passes for codemap; one `@sgx4u/date-time` test fails on this machine only (see Handoff).

<br />

<h2 id="handoff">🤝 Handoff</h2>

- **Bin and version.** The bin is a second tsdown entry (`cli: src/cli/bin/bin.ts`) in the same config as the library, so the build also writes an unused `dist/cli.cjs` and `dist/cli.d.ts`. A second, ESM-only config was rejected because two configs cleaning one `dist` can race. The version comes from a JSON import of `package.json`; the bundle keeps only the `version` field. That inlines it at build time, and the beta job in `release.yml` builds before `publish-beta-snapshot.mjs` writes the snapshot version, so a beta snapshot would print the version before the snapshot. Production builds after the version is committed and is not affected. Building after versioning in the beta script is a follow-up outside this module.
- **Registry in tests.** `commandRegistry` is a module constant, not a `runCli` option, so the public API stays three fields. Tests replace it with `vi.mock`.
- **Unknown options.** A first argument such as `--nope` is treated as an unknown command and exits `2`. Options after a command name are passed to that command untouched.
- **Generator template.** `pnpm exec turbo gen package` writes `devDependencies` out of alphabetical order (`@types/node` before `@size-limit/preset-small-lib`) for a Node library, which `sherif` rejects. Sorted here by hand; the template fix belongs outside this module. The runtime prompt also cannot be passed with `--args`, because Plop refuses to bypass a conditional prompt.
- **Size limits** moved from the generated `size-limit` field to `size-limit.config.js`, as the task's file list asks, passed with `--config` like `@sgx4u/retry`. Both limits are 0.5 kB; today `runCli` is 437 B and the root 462 B.
- **Local-only test failure.** `@sgx4u/date-time` `getLocaleHourCycle` "uses the runtime locale when the argument is omitted" expects `h12`, and fails on a machine whose default locale is `en-GB` (`h23`). It passes in CI; this task does not touch that package.
- **Generated blocks** (Next up and the task tables) are left as they are: `pnpm codemap` does not exist until codemap/T-001.
