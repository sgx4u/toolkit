---
id: config
type: module
code:
    [
        packages/config/eslint-config/,
        packages/config/prettier-config/,
        packages/config/tsconfig/,
        packages/config/tsdown-config/,
        packages/config/vitest-config/,
    ]
graph: [dir:packages/config]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧰 Shared Config 🧰</h1>

<h3 align="center">The lint, format, type, build and test presets every package extends.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code and the READMEs on 2026-12-10.** All five packages are private and are never published: `@sgx4u/eslint-config`, `@sgx4u/prettier-config`, `@sgx4u/tsconfig`, `@sgx4u/tsdown-config` and `@sgx4u/vitest-config`. All of `packages/config/**` is a protected path.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [History](#history)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Every package, and the repository root, gets the same lint rules, formatting, type settings, build output and test setup from one place, so a rule changes once.

1. `@sgx4u/eslint-config` is the ESLint flat config for the packages, including the runtime import rules that keep a universal package from importing a Node module.
2. `@sgx4u/prettier-config` is the Prettier preset: width 80, four-space tabs, double quotes.
3. `@sgx4u/tsconfig` holds the shared TypeScript presets.
4. `@sgx4u/tsdown-config` is the tsdown preset for dual ESM and CommonJS builds.
5. `@sgx4u/vitest-config` is the Vitest preset, and it ships the test helpers the packages share.

**Out of scope:** publishing; rules for one package alone (they stay in that package).

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/config/eslint-config/    index.js, index.test.js, README.md
packages/config/prettier-config/  the preset
packages/config/tsconfig/         the presets
packages/config/tsdown-config/    the preset
packages/config/vitest-config/    src/, FUNCTIONS.md, README.md
```

<br />

<h2 id="rules">📏 Rules</h2>

- A change here changes every package: run the root `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` before you hand back.
- Anything under `packages/config/**` is protected; only the Owner's account (an exempt author) may change it without review by someone else, and a pull request says so.
- The `vitest-config` package is where [verification/Q-002](../verification/README.md#open-questions) proposes to put the shared test helpers.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="history">📜 History</h2>

From the pull request titles (11 pull requests).

| Date       | Pull request                                      | Title                                                                                     |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 2026-11-25 | [#10](https://github.com/sgx4u/toolkit/pull/10)   | Audit string and the config presets                                                       |
| 2026-11-25 | [#12](https://github.com/sgx4u/toolkit/pull/12)   | Set the ESLint parser tsconfig root from each config file                                 |
| 2026-11-25 | [#15](https://github.com/sgx4u/toolkit/pull/15)   | Set tsconfigRootDir on the ESLint parser config object                                    |
| 2026-11-25 | [#20](https://github.com/sgx4u/toolkit/pull/20)   | Resolve the node tsconfig preset by relative path in every config package                 |
| 2026-11-30 | [#78](https://github.com/sgx4u/toolkit/pull/78)   | Document how config presets treat an explicit undefined                                   |
| 2026-11-30 | [#85](https://github.com/sgx4u/toolkit/pull/85)   | Test that config presets replace a field set to undefined                                 |
| 2026-12-03 | [#174](https://github.com/sgx4u/toolkit/pull/174) | fix(eslint-config): second review pass over packages/config, template-literal import bans |
| 2026-12-03 | [#186](https://github.com/sgx4u/toolkit/pull/186) | refactor(eslint-config): define helpers after their callers in index files                |
| 2026-12-03 | [#190](https://github.com/sgx4u/toolkit/pull/190) | chore: extend the node tsconfig preset from the root tsconfig                             |
| 2026-12-03 | [#191](https://github.com/sgx4u/toolkit/pull/191) | chore(eslint-config): typecheck index.js and its tests                                    |
| 2026-12-04 | [#211](https://github.com/sgx4u/toolkit/pull/211) | Fix eslint-config test types for ESLint 10.16                                             |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                       | Task                              | Depends on         | Status  |
| ---------------------------------------- | --------------------------------- | ------------------ | ------- |
| [config/T-001](./T-001-verify-config.md) | Verify the shared config packages | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
