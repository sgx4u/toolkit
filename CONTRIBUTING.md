# Contributing

## Setup

1. Install Node 24. `.nvmrc` is the version for development. CI also runs package tests on the current Node 22 release. The workspace installs on `^22.22.1`, `^24.11.0`, or Node 26 and newer, because that is what tsdown, ESLint, and lint-staged accept. Published packages declare `node >= 22.12`.
2. Enable Corepack, or install pnpm 11.25.0. The `packageManager` field is the pin.
3. Run `pnpm install`.
4. Run `pnpm test`.

The root package is `@sgx4u/toolkit`.

`pnpm install` runs Lefthook through the `prepare` script. When `core.hooksPath` is already set, that hook path stays. Commits go through commitlint (Conventional Commits) and lint-staged. The development commands are in the [README](./README.md#development).

## Branches

Open a pull request from a fork.

| Target                       | When                                                     |
| ---------------------------- | -------------------------------------------------------- |
| `develop`                    | The change is ready for the stable line. Default branch. |
| `beta`                       | The change is an experiment.                             |
| `release/<package>/v<major>` | A patch or minor fix for that older major.               |

Pull requests are squash-merged. Promote `develop` into `production` with a rebase merge when a stable release is ready. Publishing runs from `beta`, `production`, and `release/**`. Merge settings are in [Releases](./README.md#releases).

Graduate an experiment from its feature branch:

1. Squash-merge the feature branch into `beta` so the snapshot publish includes it.
2. Rebase that branch onto `develop` and open the pull request into `develop`. Changesets start with the first public release.
3. After it lands, merge `develop` into `beta` with a merge commit so the experimental line picks up the stable copy. Commands are in [Keeping beta in sync](./README.md#keeping-beta-in-sync).

`beta` holds every experiment still in progress, so the graduation pull request comes from the feature branch. If that branch was deleted, recreate the change on a new branch from `develop`.

## Pull requests

Every pull request that changes published behavior includes:

- tests for the behavior you changed
- a README update when the public API changes

Changesets start with the first public release. Do not add one on a pull request until then. The format remains in [.changeset/README.md](./.changeset/README.md).

A security fix follows [SECURITY.md](./SECURITY.md).

## Checks

Pull requests into `develop`, `beta`, `production`, and `release/**` run [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

| Check                           | What it runs                                                                                                                                                                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci / lint-and-typecheck`       | Affected package lint, then `pnpm lint:repo` (root ESLint, Prettier, `turbo boundaries`, sherif, `scripts/check-links.mjs`, `scripts/check-package-rules.mjs`), then affected package typecheck, then `tsc --noEmit` for the generator. |
| `ci / test`                     | `pnpm test`.                                                                                                                                                                                                                            |
| `ci / build-and-check-packages` | Affected `check:package` (the task depends on `build`; publint and attw) and `scripts/check-pack.mjs`. The pull request changeset check is paused until the first public release.                                                       |

`scripts/check-links.mjs` requires every `link:` and `file:` dependency to resolve inside this repository. See [Local linking](#local-linking). Keep package names and imports on the public `@sgx4u` scope.

`scripts/check-package-rules.mjs` checks the folder layout, names, types, guides, `FUNCTIONS.md` rows and size budget file of every package. `scripts/verify-baseline.json` lists the known findings: fix a new finding in the code instead of adding it there, and remove an entry when you fix it.

### Protected core files

Pull requests into `develop` and `production` also run [`protected-files`](./.github/workflows/protected-files.yml). You can freely change package source (`packages/<name>/src/`), package `README.md` files, and `FUNCTIONS.md` to fix bugs or add features. The files that hold the system together are protected, and a pull request from an outside contributor that changes one of them fails this check until the owner reviews it. The protected files are:

- root build and workspace setup: `turbo.json`, `tsconfig.json`, `pnpm-workspace.yaml`, `package.json`, `eslint.config.js`, `turbo/`, and `.vscode/`
- automation, dependencies, and releases: `.github/`, `pnpm-lock.yaml`, `.npmrc`, `.nvmrc`, and `.changeset/config.json`
- hooks, commit rules, and formatting: `lefthook.yml`, `commitlint.config.js`, `.editorconfig`, `.prettierignore`, `.gitattributes`, and `scripts/`
- agent rules, the product definition, and legal files: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `docs/brain/product.md`, `LICENSE`, and `SECURITY.md`
- the shared config presets in `config/`, and in every package its `package.json`, `tsconfig.json`, `tsdown.config.ts`, `turbo.json`, `eslint.config.js`, and `vitest.config.ts`

The full list, with the exempt authors, is in [`.github/protected-files.txt`](./.github/protected-files.txt). If your change needs one of these files, say why in the pull request description.

Optional checks, once the repository requires them: `ci / test-node-22`, `ci / test-node-22-12`, `ci / test-time-zones`, `ci / review-dependencies`, `ci / preview-packages`, `security / codeql`, `security / secrets-scan`. `test-node-22` runs affected package tests on Node 22. The `security` workflow is CodeQL and gitleaks, including a weekly run.

## Packages

```sh
pnpm exec turbo gen package
```

The generator asks for the name, the kind, the runtime, and the owner. A config package ignores the runtime answer and uses `node`. To skip the prompts, pass all four answers in order: `pnpm exec turbo gen package --args <name> <kind> <runtime> <owner>`, such as `--args date-math regular universal sgx4u`. Use lowercase kebab-case starting with a letter, and name the one job the package does. The generator reserves `config`, `toolkit`, `utils`, `common`, and `shared`. A library publishes as `@sgx4u/<name>`. A config preset stays in this repository and is not published.

| Kind      | Folder            | Runtime                                                                                                                |
| --------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `config`  | `config/<name>`   | `node`. Private workspace tooling. Not published, and no changeset.                                                    |
| `regular` | `packages/<name>` | `universal`, `edge`, or `node`. Published. The generator's initial changeset is paused until the first public release. |

`@sgx4u/internal` lives at `packages/internal`. It is private, is not published, and is not a config preset. Libraries import it as a `devDependency` with `workspace:*`. tsdown inlines it into `dist`, so a published install has no runtime dependency on it. The `@sgx4u/source` export condition is resolved only in this workspace; a published install uses `dist`.

The generator writes the package files and puts the owner in the package README. Changesets start with the first public release, so a regular package does not get an initial changeset yet. A config package is `"private": true`, keeps version `1.0.0`, and does not get a changeset. It also omits the publish fields a library declares, including `sideEffects`, `files`, `engines`, and the registry metadata. The private flag is what keeps it off npm. `CODEOWNERS` already assigns every path to `@sgx4u`.

A runtime dependency on another toolkit package uses `workspace:^`. Presets and other dev tooling use `workspace:*`. Third-party versions use `catalog:`. Add a catalog entry when a package in this repository needs that dependency.

Pick the runtime from [Runtimes](./README.md#runtimes).

Libraries keep `src/index.ts` as a re-export list of each function and its public types. There is no per-function `index.ts`. Each function is a kebab-case folder under `src` with `<name>.ts`, `<name>.type.ts` when a public type exists, `<name>.test.ts`, and `<name>.md`. The generator writes that folder for `packageIdentifier`, plus `FUNCTIONS.md`. The guide headings, in order, are Import, Signature, Parameters, Examples, and Edge cases. The guide's first sentence, the JSDoc summary, and the `FUNCTIONS.md` description say the same thing. Shared code lives in `src/constants`, `src/data`, or `src/utils` only when more than one function uses it. Functions have explicit return types. tsdown writes ESM and CommonJS into `dist` (`index.js` with `index.d.ts`, and `index.cjs` with `index.d.cts`). The `files` field publishes `dist`, `src`, `README.md`, and `FUNCTIONS.md`, and excludes tests and the function guides. The export map lists `@sgx4u/source`, then `import` and `require` with `types` before the runtime file, and sets `main`, `module`, and `types`. `"sideEffects"` is false. The Vitest config fails below 90 percent lines or 84 percent branches. A published library's `check:package` script runs publint, attw, and size-limit. Its size budget lives in `size-limit.config.js` in the package root, which the script reads with `--config ./size-limit.config.js`, and it budgets the scaffold import.

## Code conventions

Order function declarations top-down: the exported function first, then the functions it calls directly in call order, then their callees, breadth-first, each helper once. Constants and types that must be initialized before use stay above the functions. Helpers stay function declarations.

## Local linking

From the app you are changing alongside a package:

```sh
pnpm link --hard ../toolkit/packages/<name>
```

That writes a `link:` or `file:` entry. `pnpm unlink` removes it. Commit `workspace:` ranges.

## Questions

Where to ask is in [SUPPORT.md](./SUPPORT.md).
