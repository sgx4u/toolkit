<div align="center">
<h1 align="center">🧪 Checks and CI 🧪</h1>

<h3 align="center">What runs on your machine, what runs on a pull request, and which checks block a merge.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/3-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 3" />
    <img src="https://img.shields.io/badge/REPOSITORY-16a34a?style=for-the-badge&labelColor=353535" alt="Repository" />
</p>
</div>

<br />

<h2 id="local">💻 Local checks</h2>

Run them from the repository root; they work in PowerShell, cmd and bash. **`pnpm check` is the bar before anything is pushed**: it runs everything CI's required jobs run.

| Command                | What it runs                                                                                                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`            | Package lint tasks, then `pnpm lint:repo`: root ESLint, Prettier over every file, `turbo boundaries`, sherif, `check-package-rules`, `pnpm functions --check` and `pnpm tasks --check`. |
| `pnpm typecheck`       | Package typechecks, then the generator.                                                                                                                                                 |
| `pnpm test`            | Package tests, then `node --test scripts/*.test.mjs`.                                                                                                                                   |
| `pnpm check`           | All of the above, then `check:package` per package (publint, attw, size limits) and `scripts/check-pack.mjs` (what each tarball would contain: no tests, a `LICENSE`).                  |
| `pnpm size:fit [name]` | Builds and rewrites size limits to the smallest 0.01 kB step with at least 2% headroom. Run it when `check:package` reports a limit to fit.                                             |
| `pnpm tasks`           | Writes the **Next up** list and every module's task table in `docs/brain/` from the task files.                                                                                         |
| `pnpm functions`       | Writes the `FUNCTIONS.md` of each library under `packages/` and the function lines of its README from the JSDoc summaries.                                                              |

`scripts/check-package-rules.mjs` checks four rules in every library under `packages/`: the function folder layout, that entry files only re-export, and that every exported function has a JSDoc block with a summary and an example, where any `@see` link names a real export and no guide file sits beside the function, and a `FUNCTIONS.md` row. `pnpm functions` writes those rows from the JSDoc, and `pnpm lint:repo` fails when they are stale. What "verified" means beyond that is in the [verification module](../brain/modules/verification/README.md#checklist).

<br />

<h2 id="ci">☁️ CI on pull requests</h2>

`.github/workflows/ci.yml` runs once per pull request into `develop`, `beta`, `production` or `release/**`, and again on every push to `production` and to a `release/**` branch. Those are the branches a release publishes from, so the commit that publishes carries its own results, and the `ci` badge of a README shows the status of `production`. A push checks every package and skips the two optional jobs, which need a pull request. A push to `develop` or `beta` does not rerun CI, because the pull request run already checked the same commits.

| Job                        | Required | What it does                                                                          |
| -------------------------- | -------- | ------------------------------------------------------------------------------------- |
| `lint-and-typecheck`       | yes      | Affected package lint, `pnpm lint:repo`, affected typecheck, the generator typecheck. |
| `test`                     | yes      | `pnpm test`.                                                                          |
| `build-and-check-packages` | yes      | Affected `check:package` and the pack check.                                          |
| `review-dependencies`      | no       | GitHub dependency review of the lock file change.                                     |
| `preview-packages`         | no       | Publishes preview tarballs with `pkg-pr-new`; separate from npm releases.             |

- **Required checks are bound by job name** in the rulesets. Renaming one blocks every pull request until the ruleset is updated.
- **Affected packages only, into `develop`.** Jobs set `TURBO_SCM_BASE` to the pull request's base commit, so `turbo --affected` checks only what changed. A pull request into `beta`, `production` or a release branch leaves it unset, so every package is checked before a publish. The trade-off: two pull requests that each fit a size limit can overflow it together on `develop`; the next full run catches it.
- **Least privilege.** The workflow grants no permissions by default and each job adds only what it needs. Values a pull request controls reach a `run` step through `env`, never through `${{ }}` inside the script.

<br />

<h2 id="other-workflows">🛡️ Other workflows</h2>

- **`security.yml`** runs CodeQL (job id `analyze`) and gitleaks (`secrets-scan`) on pull requests, pushes and every Monday. Do not rename the file or the `analyze` job, and do not set a CodeQL category: code scanning keys its results by those.
- **`protected-files.yml`** fails a pull request from an outside contributor that changes a core file (root configs, `.github/`, `scripts/`, `config/`, each package's config files, `AGENTS.md`, `docs/brain/product.md` and others). The list and the exempt authors (the Owner, Dependabot and the release app) are in `.github/protected-files.txt`. It uses `pull_request_target` and checks out nothing: it fetches the rules and the matcher from the default branch through the API, so a pull request cannot weaken its own check. It is not a required check.
- **`release.yml`** publishes; see [the next chapter](./03-branches-and-releases.md).

<br />

<p align="center">
    <a href="./01-the-repository.md">← Previous: The repository</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./03-branches-and-releases.md"><b>Next: Branches and releases →</b></a>
</p>
