# Contributing

## Setup

1. Install Node 24. `.nvmrc` is the version for development. The workspace installs on `^22.22.1`, `^24.11.0`, or Node 26 and newer, because that is what tsdown, ESLint, and lint-staged accept. Published packages declare `node >= 22.12`.
2. Enable Corepack, or install pnpm 11.25.0. The `packageManager` field is the pin.
3. Run `pnpm install`.
4. Run `pnpm test`.

The root package is `@sgx4u/toolkit-root`. `@sgx4u/toolkit`, in `packages/toolkit`, has no code and depends on every library; the package generator adds a new library to its dependencies, and its README lists the libraries by hand.

`pnpm install` runs Lefthook through the `prepare` script. When `core.hooksPath` is already set, that hook path stays. Commits go through commitlint (Conventional Commits) and lint-staged. The development commands are in the [README](./README.md#development).

## Branches

Open a pull request from a fork.

| Target                       | When                                                     |
| ---------------------------- | -------------------------------------------------------- |
| `develop`                    | The change is ready for the stable line. Default branch. |
| `beta`                       | The change is an experiment.                             |
| `release/<package>/v<major>` | A patch or minor fix for that older major.               |

Pull requests are squash-merged. Promote `develop` into `production` with a fast-forward push when a stable release is ready, so both branches hold the same commits: `git push origin origin/develop:production`. Publishing runs from `beta`, `production`, and `release/**`. Merge settings are in [Releases](./README.md#releases).

Graduate an experiment from its feature branch:

1. Squash-merge the feature branch into `beta` so the snapshot publish includes it.
2. Rebase that branch onto `develop` and open the pull request into `develop`.
3. After it lands, merge `develop` into `beta` with a merge commit so the experimental line picks up the stable copy. Commands are in [Keeping beta in sync](./README.md#keeping-beta-in-sync).

`beta` holds every experiment still in progress, so the graduation pull request comes from the feature branch. If that branch was deleted, recreate the change on a new branch from `develop`.

## Pull requests

Every pull request that changes published behavior includes:

- tests for the behavior you changed
- a README update when the public API changes

An id such as `object/T-001` in a commit names a task in the owner's own plan. A contributor's pull request does not need one.

A pull request that changes what a caller of a released library can notice adds a changeset with `pnpm changeset`. A library before its first release gets none. When one is needed and how to write it are in [.changeset/README.md](./.changeset/README.md).

A security fix follows [SECURITY.md](./SECURITY.md).

## Checks

Pull requests into `develop`, `beta`, `production`, and `release/**` run [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

| Check                           | What it runs                                                                                                                                                                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci / lint-and-typecheck`       | Affected package lint, then `pnpm lint:repo` (root ESLint, Prettier, `turbo boundaries`, sherif, `scripts/check-package-rules.mjs` and the function-list check), then affected package typecheck, then `tsc --noEmit` for the generator. |
| `ci / test`                     | `pnpm test`.                                                                                                                                                                                                                             |
| `ci / build-and-check-packages` | Affected `check:package` (the task depends on `build`; publint, attw and the fitted size limits) and `scripts/check-pack.mjs`.                                                                                                           |

Keep package names and imports on the public `@sgx4u` scope. A library in `packages/<name>` is named `@sgx4u/<name>`; a preset in `config/<name>` is named `@sgx4u/<name>`.

`scripts/check-package-rules.mjs` checks four things in every library under `packages/`: the function folder layout (a source file, a test file, and `<name>.type.ts` when the source file itself declares a public type; a type file that is imported and missing fails the type check), that entry files only re-export, that every exported function has a JSDoc block with a summary and an example, where any `@see` link names a real export and no guide file sits beside the function, and that every exported function has a row in the package's `FUNCTIONS.md`. It does not read the presets under `config/` (the two that export a function, `tsdown-config` and `vitest-config`, keep a `FUNCTIONS.md` written by hand), and it does not check the JSDoc of internal functions; a reviewer reads those. See [Function documentation](#function-documentation).

### Protected core files

Pull requests into `develop` and `production` also run [`protected-files`](./.github/workflows/protected-files.yml). You can freely change package source (`packages/<name>/src/`), package `README.md` files, and `FUNCTIONS.md` to fix bugs or add features. The files that hold the system together are protected, and a pull request from an outside contributor that changes one of them fails this check until the owner reviews it. They are the root build and workspace setup, automation and releases, hooks and commit rules, the legal files, `scripts/`, the presets in `config/`, and each package's own config files.

The exact list, with the exempt authors, is in [`.github/protected-files.txt`](./.github/protected-files.txt). If your change needs one of these files, say why in the pull request description.

Optional checks, once the repository requires them: `ci / review-dependencies`, `ci / preview-packages`, `security / codeql`, `security / secrets-scan`. The `security` workflow is CodeQL and gitleaks, including a weekly run.

## Packages

A library is one area a developer looks for, such as `http` for everything that talks over HTTP. A new function goes in the library whose area it serves, whatever its technique. Open an issue before you add a library: most functions have a place already.

```sh
pnpm exec turbo gen package
```

The generator asks for the name, the kind, the runtime, and the owner. A config package ignores the runtime answer and uses `node`. To skip the prompts, pass all four answers in order: `pnpm exec turbo gen package --args <name> <kind> <runtime> <owner>`, such as `--args date-math regular universal sgx4u`. Use lowercase kebab-case starting with a letter, and name the area the package covers. The name `toolkit` is taken by the root workspace package. A library publishes as `@sgx4u/<name>`. A config preset stays in this repository and is not published.

| Kind      | Folder            | Runtime                                                             |
| --------- | ----------------- | ------------------------------------------------------------------- |
| `config`  | `config/<name>`   | `node`. Private workspace tooling. Not published, and no changeset. |
| `regular` | `packages/<name>` | `universal` or `node`. Published as `@sgx4u/<name>`.                |

The `@sgx4u/source` export condition is resolved only in this workspace; a published install uses `dist`.

The generator writes the package files and puts the owner in the package README. A config package is `"private": true`, keeps version `1.0.0`, and does not get a changeset. It also omits the publish fields a library declares, including `sideEffects`, `files`, `engines`, and the registry metadata. The private flag is what keeps it off npm. `CODEOWNERS` already assigns every path to `@sgx4u`.

Write a function once. Before you add one, or a private helper, look for it in the `FUNCTIONS.md` of the other packages and import it. A second version is right only for a helper of a few lines, when the import would make a circle, when it is measurably too slow, or when it has to behave differently.

A runtime dependency on another toolkit package uses `workspace:^`. Presets and other dev tooling use `workspace:*`. Third-party versions use `catalog:`. Add a catalog entry when a package in this repository needs that dependency.

Pick the runtime from [Runtimes](./README.md#runtimes). When a few functions of a `universal` library need Node, export them from `src/node.ts` as the `./node` entry and name their files in `nodeFiles` in the library's `eslint.config.js`.

Libraries keep `src/index.ts` as a re-export list of each function and its public types; there is no per-function `index.ts`. Each function is a kebab-case folder under `src` with `<name>.ts`, `<name>.type.ts` when a public type exists, and `<name>.test.ts`. Shared code lives in `src/constants`, `src/data`, or `src/utils` only when more than one function uses it. A library with several topics has a section per topic in its README and a list of each topic's functions in `src/topics/`; only tests import those lists, and one test fails when an export is in none of them. Functions have explicit return types. `pnpm functions` writes `FUNCTIONS.md` from the JSDoc summaries and keeps the function lines of the package README in step.

tsdown writes ESM and CommonJS into `dist`, and the `files` field publishes `dist`, `src`, `README.md`, and `FUNCTIONS.md` without tests. The Vitest config fails below 90 percent lines or 84 percent branches. A published library's `check:package` script runs publint, attw, and `scripts/check-size-budget.mjs`: every limit in `size-limit.config.js` must be its fitted limit, the smallest 0.01 kB step with at least 2% headroom. Run `pnpm size:fit <name>` from the root after a change in size, and commit the limits. `pnpm version-packages` does it for a release, because `codemap` contains its own version.

A package is one bundle, so a module-level constant that a bundler cannot drop is paid for by every import of the package. Put `/* @__PURE__ */` before a call that builds one, such as `/* @__PURE__ */ new Set(["a"])`. When the value itself has a spread, a template with a variable or arithmetic, wrap it: `/* @__PURE__ */ (() => [...first, ...second])()`.

## Function documentation

A function's JSDoc is its only documentation. Write it to this standard.

- Every function has a JSDoc block, exported or internal. A helper in a test file needs one only when its name does not say what it does. An exported function's block follows the parts below. An internal function's block is one sentence on what it does, plus only what its name and types do not show.
- The block sits on the function. With overloads, it sits on the first overload only and covers every form, because editors show it for all overloads.
- The parts, in order: a summary, a body, `@returns`, `@throws`, `@decision`, `@example` and `@see`.
- The summary is the first paragraph, written as one sentence. The generated function lists read it.
- The body says what a caller can observe for the whole call: order, ties, empty input, what is copied, and the natural result for a value the function cannot use.
- Add `@returns` only when the result has a shape worth describing. Add `@throws` whenever the function can throw. Add at least one `@example` always. Add `@see {@link otherFunction}` for related functions.
- Each field of the arguments type has a description of its meaning and allowed values, and `@defaultValue` when it is optional with a default. Everything about one argument lives on its field and is not repeated on the function.
- Do not use `@param`, `@typeParam`, `@remarks` or `@since`.
- There is no length limit. Every sentence states something a caller can observe, and nothing repeats what the types say.
- Comments inside a function body explain why the code is written that way, for whoever edits it. They do not reach callers and are never the contract.
- Rules that span functions, such as a size limit, go in the package README.
- The built package keeps the JSDoc in its `.d.ts` files, so editors show it on hover.

A `@decision` line records a deliberate choice that a careful reviewer would otherwise question: a case the function does not handle on purpose, a check it has or lacks on purpose, a difference from a sibling function, a limit and what it counts, an algorithm kept for a stated reason, or a natural result left as it is. It sits in the JSDoc block of the function it is about, exported or internal, after `@throws` and before `@example`. It is one sentence that states the choice as behaviour in the present tense, plus a short reason only when the reason is not obvious:

```ts
/**
 * @decision The limit counts the combinations, not the items they hold together.
 */
```

A `@decision` line is true of the code as it is. It is not history, so it never says "no longer" or "was removed", and it never mentions a review or a finding. Most functions have none. A choice that covers the whole package, such as no runtime type checks on typed arguments, is written once as a Rule in the module README and is not repeated on functions. A `@decision` line and a module Rule are decided: only the Owner changes or removes one, and anyone who edits the code keeps both and the behaviour they state. Each one gives its reason, so a reviewer can weigh it. Code that does not do what the line says is a finding, and so is a reason that does not hold for a caller in ordinary use, shown with the input.

`pnpm functions` writes the `FUNCTIONS.md` of each library under `packages/` from the summaries; it does not read the presets under `config/`. `scripts/check-package-rules.mjs` checks that every exported function has a summary and an example, that each `@see {@link name}` names an export, and that no guide file sits beside a function.

## Code conventions

Order function declarations top-down: the exported function first, then the functions it calls directly in call order, then their callees, breadth-first, each helper once. Constants and types that must be initialized before use stay above the functions. Helpers stay function declarations.

## Local linking

From the app you are changing alongside a package:

```sh
pnpm link --hard ../toolkit/packages/<name>
```

That writes a `link:` or `file:` entry in the app. `pnpm unlink` removes it.

## Questions

Where to ask is in [SUPPORT.md](./SUPPORT.md).
