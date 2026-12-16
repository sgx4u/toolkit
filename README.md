<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="./logo.svg" width="75" alt="SGX4U" />
    </a>

<h1 align="center">⚙️ @sgx4u/toolkit ⚙️</h1>

<h3 align="center">Public Turborepo of shared <a href="https://www.npmjs.com/search?q=%40sgx4u"><code>@sgx4u</code></a> packages.</h3>

<p align="center">
    <a href="./.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-22.22%20%7C%2024.11%20%7C%2026-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node 22.22, 24.11, or 26" /></a>
</p>

<p align="center">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white" alt="pnpm" />
    <img src="https://img.shields.io/badge/Turborepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white" alt="Turborepo" />
    <img src="https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white" alt="ESLint" />
    <img src="https://img.shields.io/badge/Prettier-F7B93E?style=for-the-badge&logo=prettier&logoColor=white" alt="Prettier" />
    <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
</p>

<p align="center">
    <a href="./CONTRIBUTING.md">Contributing</a>
    &middot;
    <a href="./CHANGELOG.md">Changelog</a>
    &middot;
    <a href="./.github/ISSUE_TEMPLATE/bug-report.yml">Report a bug</a>
    &middot;
    <a href="./.github/ISSUE_TEMPLATE/feature.yml">Request a feature</a>
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [About](#about)
- [Packages](#packages)
- [Runtimes](#runtimes)
- [Installation](#installation)
- [Usage](#usage)
- [Development](#development)
- [Releases](#releases)
- [Repository](#repository)
- [Contributing](#contributing)
- [License](#license)

<br />

<h2 id="about">💫 About</h2>

Libraries live in `packages/<name>`. A published library declares `"node": ">=22.12"`. It builds with tsdown and ships ESM and CommonJS. `import` resolves `dist/*.js` with `dist/*.d.ts`. `require` resolves `dist/*.cjs` with `dist/*.d.cts`. The `@sgx4u/source` export condition points at TypeScript source (`src/index.ts`). This workspace resolves it through `customConditions`. A published install uses `dist`. `@sgx4u/source` is workspace-only.

Inside this repo, a runtime dependency on another toolkit package uses `workspace:^`. Dev dependencies use `workspace:*`. Third-party versions live in the pnpm catalog in `pnpm-workspace.yaml`. Add a catalog entry when a package needs that dependency.

The root workspace package is `@sgx4u/toolkit`. It is private and has no `version`, so it is never published.

<br />

<h2 id="packages">📦 Packages</h2>

Libraries live in `packages/<name>`. No library has been published yet. Each one is added here when it lands.

- 💠 Run `pnpm exec turbo gen package`. The generator asks for the package name, the kind, the runtime, and the owner. It writes the package files for that runtime, including the TypeScript, build, and test config. Each function is a folder under `src` with `<name>.ts`, `<name>.type.ts` when the function has a public type, `<name>.test.ts`, and `<name>.md`. The guide headings, in order, are Import, Signature, Parameters, Examples, and Edge cases. There is no per-function `index.ts`. `src/index.ts` re-exports the function and its public types, and `FUNCTIONS.md` lists every export. The generated Vitest config fails the test run below 90 percent lines or 84 percent branches. A published library also gets a `size-limit.config.js` that budgets the scaffold import with `size-limit`. After the first build, run `pnpm size:fit <name>` so each limit leaves exactly 2% headroom, which `check:package` checks. Replace the scaffold, and describe the library in its README, before the first release.

<br />

<h2 id="runtimes">🌐 Runtimes</h2>

Each library picks one runtime.

| Runtime     | Choose it when                                                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `universal` | The same source runs in browsers, workers, and Node, using web standards.                                                        |
| `edge`      | The code targets an edge runtime and may use web standards plus the Workers `nodejs_compat` modules that have an implementation. |
| `node`      | The code needs Node itself: processes, the full filesystem, or another API outside the edge subset.                              |

`pnpm exec turbo gen package` writes the TypeScript preset, the tsdown platform, and the Vitest environment for the runtime you pick. Change those as a set.

`turbo boundaries` reads the tags in each package's `turbo.json`. A library carries one layout tag and one runtime tag, and each rule has to allow the dependency. A dependency matches an allow list when it carries at least one listed tag. The lists are explicit because an empty allow list permits every dependency.

| Source tag          | May depend on                                                        |
| ------------------- | -------------------------------------------------------------------- |
| `runtime:universal` | `runtime:universal`, `layout:config`                                 |
| `runtime:edge`      | `runtime:universal`, `runtime:edge`, `layout:config`                 |
| `runtime:node`      | `runtime:universal`, `runtime:edge`, `runtime:node`, `layout:config` |
| `layout:package`    | `layout:package`, `layout:config`                                    |
| `layout:config`     | Denies `layout:package`. Tooling may not depend on a library.        |

| Runtime     | TypeScript presets               | tsdown `platform`                        | Vitest |
| ----------- | -------------------------------- | ---------------------------------------- | ------ |
| `universal` | `library.json`                   | `neutral`, the preset default            | `node` |
| `edge`      | `library.json`, then `edge.json` | `neutral`, the preset default            | `node` |
| `node`      | `library.json`, then `node.json` | `node`, passed as `{ platform: "node" }` | `node` |

The presets are described in [`@sgx4u/tsconfig`](./config/tsconfig/README.md). tsdown builds CommonJS with the `node` platform for every runtime, and tests run in Node for every runtime. [`@sgx4u/eslint-config`](./config/eslint-config/README.md) decides which imports `src` may use for each runtime.

<br />

<h2 id="installation">📥 Installation</h2>

Install a published library from the `@sgx4u` scope. `<name>` is that library's kebab-case name.

```sh
pnpm add @sgx4u/<name>       # pnpm
npm install @sgx4u/<name>    # npm
yarn add @sgx4u/<name>       # yarn
```

Node 22.12 or newer. `import` loads the ESM build. `require()` loads the CommonJS build.

<br />

<h2 id="usage">💡 Usage</h2>

Import the export you need from the package. The package README lists the exports and what each one does for a caller.

<br />

<h2 id="development">🛠️ Development</h2>

Install Node 24 (`.nvmrc`) and pnpm 11.25.0 (the `packageManager` field in `package.json`). The workspace `engines.node` range is `^22.22.1 || ^24.11.0 || >=26`. That is the range tsdown, ESLint, and lint-staged all accept, so CI can install on the current Node 22 release and on Node 24 without turning `engineStrict` off. Node 24.0 through 24.10 is outside the range because tsdown requires 24.11 or newer on that line. A published library stays on `>=22.12`, which is the runtime it ships.

```sh
pnpm install
pnpm check
```

| Command          | What it runs                                                                                                                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`       | `turbo run dev`. The task stays running. A library that builds with tsdown runs `tsdown --watch`.                                                                                                                                                         |
| `pnpm lint`      | Package lint tasks, then `pnpm lint:repo`: root ESLint, Prettier, `turbo boundaries`, sherif, `scripts/check-links.mjs` and `scripts/check-package-rules.mjs`. The root ESLint config ignores `packages/**` and `config/**`, so each file is linted once. |
| `pnpm typecheck` | Package typecheck tasks, then `tsc --noEmit` for the generator.                                                                                                                                                                                           |
| `pnpm test`      | Package tests, then `node --test` on `scripts/*.test.mjs`.                                                                                                                                                                                                |
| `pnpm build`     | `turbo run build`.                                                                                                                                                                                                                                        |
| `pnpm check`     | Everything CI runs: `pnpm lint`, `pnpm typecheck`, `pnpm test`, then `turbo run check:package` (publint, attw, and `scripts/check-size-budget.mjs`: every size limit fitted to 2% headroom) and `scripts/check-pack.mjs`.                                 |
| `pnpm size:fit`  | Builds the packages and rewrites every size limit to the smallest 0.01 kB step with at least 2% headroom. `pnpm size:fit <name>` does one package.                                                                                                        |
| `pnpm format`    | Prettier write. `pnpm lint` runs the Prettier check.                                                                                                                                                                                                      |

Changesets start with the first public release. Until then, pull requests do not add a release note. The format remains in [.changeset/README.md](./.changeset/README.md).

<br />

<h2 id="releases">🚀 Releases</h2>

| Branch                       | Role                                                                 | npm dist-tag                                       |
| ---------------------------- | -------------------------------------------------------------------- | -------------------------------------------------- |
| `develop`                    | Default branch. Stable integration. Pull requests squash-merge here. | Integration only.                                  |
| `beta`                       | Experimental line. It can move ahead of `develop`.                   | `beta`, snapshots `1.0.0-beta-<timestamp>`.        |
| `production`                 | Stable releases. Promote `develop` with a rebase merge.              | `latest`, after the Version Packages pull request. |
| `release/<package>/v<major>` | Patch and minor fixes for an older major.                            | `previous`.                                        |

Pushes to `beta`, `production`, and `release/**` run [`.github/workflows/release.yml`](./.github/workflows/release.yml).

- `beta` publishes with `changeset version --snapshot beta`, then replaces that version with the committed package version, `beta`, and the publish time in milliseconds since 1970. A package at `1.0.0` published on 12 December 2026 at midnight UTC is `1.0.0-beta-1797033600000`. The version stays uncommitted. The publish-snapshot job has `contents: read`, and `scripts/publish-beta-snapshot.mjs` builds after it writes the snapshot versions, so a package that prints its own version reports the snapshot, then restores the checkout. A committed prerelease could ride a graduation onto `develop`, and the rebase into `production` would publish it as `latest`.
- `production` opens a **Version Packages** pull request through the release GitHub App. Merging it publishes `latest` from the `release` environment with npm trusted publishing and provenance, and creates GitHub releases. The workflow then opens `sync/consumed-changesets-*` into `develop`. Squash-merge that pull request before the next promotion. The branch only deletes changeset files `production` already consumed. A pull request whose head is `production` would list commits already on `develop`, because a squash merge is not an ancestor.
- `release/**` publishes the `previous` dist-tag.

Every publish job, stable or beta snapshot, runs in the `release` GitHub environment. Only `production`, `beta`, and `release/**` may deploy to it. Each publish waits until the owner approves the run on its workflow page, and administrators cannot skip that approval. The environment holds no secrets, because npm trusted publishing needs no token.

The first `1.0.0` of a library is published once from a laptop, so npm can attach a trusted publisher. Later versions come from `release.yml`. Leave `registry-url` unset on `actions/setup-node`, and add no `NPM_TOKEN` secret. Either one writes an empty `_authToken`, and npm then skips the trusted publisher. A release with no libraries exits without publishing.

<h3 id="first-release-of-a-library">First release of a library</h3>

Only the owner publishes. An AI agent prepares the library and stops at its pull request, then points the owner to these steps. Run them once per library, after its pull request is merged into `develop`, with npm CLI 11.5.1 or newer and `npm login` done.

1. Start from a clean checkout of `develop` and install: `git switch develop`, `git pull`, then `pnpm install --frozen-lockfile`.
2. Build the library: `pnpm exec turbo run build --filter=@sgx4u/<name>`.
3. Publish `1.0.0`: `pnpm --filter @sgx4u/<name> publish --no-git-checks`. Use pnpm, not npm: pnpm replaces the `workspace:` and `catalog:` ranges with real versions. `--no-git-checks` is needed because pnpm only publishes from `main` or `master` by default.
4. Make `release.yml` its trusted publisher: `npm trust github @sgx4u/<name> --repo sgx4u/toolkit --file release.yml --env release --allow-publish`. The `--env release` value must match the GitHub environment name.
5. Confirm it: `npm trust list @sgx4u/<name>` shows the GitHub repository, `release.yml`, and the `release` environment.

From then on the library is released through Changesets and `release.yml`, and each publish waits for the owner's approval in the `release` environment.

<h3 id="keeping-beta-in-sync">Keeping beta in sync</h3>

Merge `develop` into `beta` with a merge commit after a security fix, and on a regular cadence:

```sh
git fetch origin
git checkout -b sync/develop-into-beta origin/beta
git merge origin/develop
```

Open a pull request into `beta` and merge it with a merge commit. A squash would drop `develop` from the ancestry of `beta`, and the next sync would replay the same commits. Linear history is required on `develop`, `production`, and `release/**`. It stays off `beta` so this merge commit can land. Feature pull requests are still squash-merged.

Graduate an experiment from its feature branch. `beta` also holds unfinished experiments, so the graduation pull request does not come from `beta`. After the change lands on `develop`, sync `beta` as above. When the same lines conflict, keep the `develop` side.

What shipped for people using the libraries is in [CHANGELOG.md](./CHANGELOG.md). Each published library keeps its own changelog beside that library, and the toolkit changelog links to it once the library is published.

Security fixes are in [SECURITY.md](./SECURITY.md).

Pull requests run the `preview-packages` job, which publishes preview tarballs. Those previews are separate from npm releases.

<br />

<h2 id="repository">📁 Repository</h2>

```text
packages/<name>      published libraries
config/<name>        private tooling presets
turbo/generators     pnpm exec turbo gen package
scripts              checks and publish scripts
```

`layout:package` covers the libraries. The dependency rules are in [Runtimes](#runtimes).

<br />

<h2 id="contributing">🤝 Contributing</h2>

Contribution rules, the pull request checklist, and the package generator are in [CONTRIBUTING.md](./CONTRIBUTING.md). Changesets start with the first public release; the format remains in [.changeset/README.md](./.changeset/README.md). Where to ask is in [SUPPORT.md](./SUPPORT.md).

<br />

<h2 id="license">📄 License</h2>

[MIT](./LICENSE) © 2026 Subhajit Ghosh
