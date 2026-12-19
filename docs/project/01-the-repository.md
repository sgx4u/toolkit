<div align="center">
<h1 align="center">🏗️ The Repository 🏗️</h1>

<h3 align="center">How the monorepo is laid out, which tools it pins, and why.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/3-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 3" />
    <img src="https://img.shields.io/badge/REPOSITORY-16a34a?style=for-the-badge&labelColor=353535" alt="Repository" />
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Layout](#layout)
- [Runtimes and boundaries](#runtimes)
- [Toolchain](#toolchain)
- [Git hooks](#hooks)
- [The package generator](#generator)
- [Dependency updates](#dependabot)

<br />

<h2 id="layout">📁 Layout</h2>

```text
packages/<name>      published libraries, one folder each
config/<name>        private tooling presets (eslint, prettier, tsconfig, tsdown, vitest)
turbo/generators     the package generator
scripts/             repository checks and their tests
docs/                the manuals (people) and the brain (agents)
```

- **Two workspace globs.** `pnpm-workspace.yaml` lists `packages/*` and `config/*`, so every folder a glob matches is a real package.
- **`"private": true` is the publish gate.** Presets are private and never published.
- **Dependency specifiers.** A runtime dependency on another toolkit library is `workspace:^`, a dev tool is `workspace:*`, and every third-party version comes from the `catalog:` in `pnpm-workspace.yaml`.

<br />

<h2 id="runtimes">🌐 Runtimes and boundaries</h2>

Each library declares one runtime tag, `universal` or `node`. `turbo boundaries` (part of `pnpm lint`) enforces who may depend on whom:

| Runtime     | May depend on                | Lints and typechecks as                      |
| ----------- | ---------------------------- | -------------------------------------------- |
| `universal` | `universal`, presets         | no Node built-ins; runs in browsers, Workers |
| `node`      | `universal`, `node`, presets | full Node                                    |

The `layout:config` tag may not depend on `layout:package`, so a preset never pulls in a library.

<br />

<h2 id="toolchain">🧰 Toolchain</h2>

- **Node.** The workspace `engines.node` is `^22.22.1 || ^24.11.0 || >=26`, the range tsdown, ESLint and lint-staged all accept. `.nvmrc` pins 24. Published libraries declare `>=22.12`, the runtime they ship for.
- **pnpm 11.** It reads only auth and registry settings from `.npmrc`; every other setting lives in `pnpm-workspace.yaml`. Dependency install scripts run only for the names in `allowBuilds`.
- **Turborepo.** Tasks are cached; `globalPassThroughEnv` passes `CI`.
- **Windows.** The Owner works on Windows, so scripts never rely on a Unix shell. Scripts that start pnpm use `scripts/pnpm-process.mjs`, because Node cannot spawn the Windows `.cmd` shim without a shell.

<br />

<h2 id="hooks">🪝 Git hooks</h2>

`pnpm install` installs Lefthook through `scripts/install-git-hooks.mjs` (a checkout that already set `core.hooksPath` keeps it).

- **pre-commit:** lint-staged runs Prettier on staged files and `eslint --fix --max-warnings 0 --no-warn-ignored` on code.
- **commit-msg:** commitlint enforces Conventional Commits. The release workflow sets `LEFTHOOK=0` so its generated commits are not rewritten.

Squash merges bypass these hooks, so CI runs the same Prettier check again inside `pnpm lint:repo`.

<br />

<h2 id="generator">🏭 The package generator</h2>

`pnpm exec turbo gen package --args <name> <kind> <runtime> <owner>` creates a package with every file the checks expect: `package.json`, the configs, `README.md`, `FUNCTIONS.md`, `size-limit.config.js` and a first function folder.

- Every prompt is always asked, so all four answers can be given on the command line; a config preset ignores the runtime answer and uses `node`.
- New libraries start with coverage thresholds of 90% lines and 84% branches.
- A library has no `LICENSE` of its own: `pnpm pack` and `pnpm publish` put the root `LICENSE` in its tarball, and `scripts/check-pack.mjs` fails a tarball without one ([D-001](../brain/product.md#d-001)).
- A library's `publishConfig` holds `access: public` and no `provenance` (see [How a release publishes](./03-branches-and-releases.md#publishing)).
- After the first build, run `pnpm size:fit <name>` so each size limit is fitted: the smallest 0.01 kB step that leaves at least 2% headroom ([verification D-005](../brain/modules/verification/README.md#d-005)).
- The generator writes no changeset; a library gets changesets from its first release on.

<br />

<h2 id="dependabot">🤖 Dependency updates</h2>

Dependabot opens pull requests into `develop` once a week. Minor and patch npm updates are grouped into one pull request; majors stay separate. A new release waits a few days before it is proposed. The schedule and limits are in `.github/dependabot.yml`.

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-checks-and-ci.md"><b>Next: Checks and CI →</b></a>
</p>
