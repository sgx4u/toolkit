---
id: verification
type: module
code: [scripts/]
updated: 2026-12-19
---

<div align="center">
<h1 align="center">📦 Verification 📦</h1>

<h3 align="center">What "verified" means for a package, and the scripts that check it.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Checklist](#checklist)
- [Decisions](#decisions)
- [Open questions](#open-questions)
- [Tasks](#tasks)

<br />

<h2 id="goal">🎯 Goal</h2>

Every package passes the same checks, and as many as possible run by one command, so "verified" means the same thing everywhere.

1. **One command.** `pnpm check` runs every automatic check.
2. **Written rules are checked by script** where a script can check them: layout, barrels, JSDoc and `FUNCTIONS.md` rows, and size limits.
3. **A review has an end.** It is done when the bar of [D-003](#d-003) is met.

**Out of scope:** the content of a package's functions; that is the package's own module.

<br />

<h2 id="code">🧩 Code</h2>

```text
package.json                       pnpm check, lint:repo, size:fit, tasks, functions
scripts/check-package-rules.mjs    four rules per package: layout, barrel, jsdoc, functions-row
scripts/function-index.mjs         FUNCTIONS.md and the README function lines from the JSDoc (--check fails on a stale list)
scripts/check-size-budget.mjs      size limits fitted to 2% headroom (--write rewrites them)
scripts/check-pack.mjs             what each tarball contains: no tests, a LICENSE
scripts/protected-files.mjs        the protected-files check (outside contributors)
scripts/task-board.mjs             the generated task blocks of these docs
.github/workflows/ci.yml           lint-and-typecheck, test, build-and-check-packages (required)
```

`pnpm check` is lint (with `pnpm tasks --check`), typecheck, test, then `check:package` per package (publint, attw, size limits) and the pack check. How CI runs them is in [Checks and CI](../../../project/02-checks-and-ci.md).

<br />

<h2 id="rules">📏 Rules</h2>

- A script or check lands with every existing finding fixed, never with a red build for code that already exists.
- `scripts/**`, the root `package.json` and `config/**` are protected paths: a pull request that changes one names it, and the Owner reads that diff.
- Scripts run on Windows and Linux: they start pnpm through `scripts/pnpm-process.mjs` and any other tool by its path, never through a Unix shell.
- Invariants that apply here: I-2, I-3 → [product](../../product.md#invariants).

<br />

<h2 id="checklist">☑️ Checklist</h2>

A package is verified when all of these hold.

- **Checks green.** `pnpm tasks`, then `pnpm check`, pass: lint with zero warnings, typecheck, tests with the coverage threshold of its `vitest.config.ts`, publint, attw, the pack check.
- **Layout.** One folder per function with its source, test and, when it has a public type, `.type.ts`; barrels only re-export; every function has a JSDoc block (an exported one with a summary and an example, an internal one with one sentence), no guide file sits beside it, and every exported function has a `FUNCTIONS.md` row. `scripts/check-package-rules.mjs` checks all of it for the libraries under `packages/`, except the JSDoc of internal functions, which a reviewer reads.
- **Sizes.** Every limit in `size-limit.config.js` is fitted to 2% headroom ([D-005](#d-005)); `pnpm size:fit <name>` writes them.
- **Names and types.** Abbreviations are ordinary words ([D-001](#d-001)) and public shapes are `type` aliases ([D-002](#d-002)). A reviewer reads these; no script checks them.
- **Docs agree.** The JSDoc is the only function documentation, `FUNCTIONS.md` and the README function lines are generated from it, and the README matches the code. A reviewer reads this.
- **Decided behaviour carries its reason.** A `@decision` line on a function and a Rule in its module README state a deliberate choice and why it was made. A reviewer reads them before judging the function and weighs the reason. Code that does not do what they say is a finding, and so is a reason that does not hold for a caller in ordinary use.
- **Tests pin behaviour.** Behaviour and edge cases are tested, and a property test uses a committed seed.
- **The bar is met** ([D-003](#d-003)): nothing reachable in ordinary use, harmful and shown by running it is left open.

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Repo-wide in effect, kept here because they define what verified means. Each is `accepted`, with the Owner's words.

<h3 id="d-001">⚖️ D-001 · Abbreviations are written as ordinary words in names</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "update the name casing to standard"

**Source.** The Owner wrote: "update the name casing to standard [rule] as you just suggested."

**Context.** Names that keep abbreviations in capitals, such as `isPAN`, need a list of exceptions to stay consistent.

**Decision.** Write an abbreviation as an ordinary word in every position: `parseJson`, `isPan`, `baseUrl`, `RgbColor`, `sanitizeHtml`, `toOpenAiTool`. This covers function, type and option names.

**Options.**

- **Words everywhere** — chosen. One rule, no per-acronym list to remember.
- **Keep acronyms in capitals** — rejected in favour of one rule with no list of exceptions.

**Consequences.**

- A reviewer checks names; no script does.

<h3 id="d-002">⚖️ D-002 · Public shapes are `type` aliases, not `interface`</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "Update the public types to types instead of interface if there isn't any negative effects of that"

**Source.** The Owner wrote: "Update the public types to types instead of interface if there isn't any negative effects of that"

**Context.** Mixing `type` and `interface` for public shapes makes the code read two ways. The Owner agreed to `type`, on the condition that it has no negative effect.

**Decision.** Declare public object shapes with `type` instead of `interface`, as long as that has no negative effect. A package that keeps an `interface` says why in a comment next to it.

**Options.**

- **`type` aliases** — chosen.
- **`interface`** — rejected as the default.

**Consequences.**

- A reviewer checks this; no script does.

<h3 id="d-003">⚖️ D-003 · A review is done when the bar is met</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "I am comfortable with 'ready' meaning 'the bar is met'"

**Source.** The Owner wrote: "I am comfortable with 'ready' meaning 'the bar is met'" and "I want all of my functions, components and all code to be safe to use, not like 100% coverage of all the imaginable edge cases."

**Context.** A review with no rule for which findings count keeps finding smaller and smaller things. The Owner wants code that is safe to use, not code proof against every imaginable input.

**Decision.** A review is done when the bar is met.

- **A finding blocks only if** it is reachable in ordinary use, harmful, and shown by running it.
- **The declared types are the contract.** There are no runtime guards against callers who break them, unless a wrong type would hang or silently damage data.
- **Every function has a declared range**, enforced and never widened without a real caller.
- **Behaviour pinned by a test and a doc** is a question for the Owner, not a finding.

**Options.**

- **A fixed bar** — chosen. A reviewer knows when to stop and what to raise.
- **Review passes until nothing is found** — rejected: it counts passes, not what a finding must show.
- **Guard every input** — rejected: code grows and slows for callers that do not exist.

**Consequences.**

- A reviewer reports only what it ran and watched fail. A suspicion that cannot be shown is left out.
- Changing a pinned behaviour is raised as an open question, not fixed.

<h3 id="d-004">⚖️ D-004 · CI checks the packages, with size headroom</h3>

<img src="https://img.shields.io/badge/STATUS_-_SUPERSEDED-7c3aed?style=for-the-badge&labelColor=353535" alt="Status: superseded" /> decided 2026-12-18, accepted by the Owner: "Set ~2% headroom on tight size limits" · superseded by [D-006](#d-006)

**Source.** The Owner chose "Set ~2% headroom on tight size limits".

**Context.** A change to a package must be checked before it merges, and a check that only the author runs is not a check.

**Decision.** `.github/workflows/ci.yml` runs on every pull request into `develop`, `beta`, `production` or a `release/**` branch, with the required jobs `lint-and-typecheck`, `test` and `build-and-check-packages`. The last one builds, then runs publint, attw and the size limits per package, and the pack check. A pull request into `develop` checks the affected packages; one into `beta`, `production` or a release branch checks every package. The optional jobs are `review-dependencies` and `preview-packages`.

**Options.**

- **Required jobs on every pull request** — chosen.
- **Checks only on a laptop** — rejected: nothing stops a red change from merging.

**Consequences.**

- `ci.yml` runs on pull requests only; a push to those branches does not rerun it.
- Two pull requests that each fit a size limit can overflow it together on `develop`; the next full run catches it.
- [D-005](#d-005) fits the size limits exactly.

<h3 id="d-005">⚖️ D-005 · Every size limit is fitted to 2% headroom, and the check enforces it</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "For all packages keep a overhead of 2%" and "Enforce the rule of 2% headroom"

**Source.** The Owner wrote: "For all packages keep a overhead of 2%" and "Enforce the rule of 2% headroom".

**Context.** A limit with 10% or more of slack hides real growth, and a limit with no slack fails on noise. Without a check, limits drift from the size they should hold.

**Decision.** Every limit in a package's `size-limit.config.js` equals its fitted limit: the smallest step of 0.01 kB that leaves at least 2% headroom over the built size (kB = 1000 bytes). `check:package` runs `scripts/check-size-budget.mjs`, which fails when any limit is not its fitted limit: an entry with less than 2% headroom fails, and so does a limit left higher than it needs. `pnpm size:fit` builds the packages and rewrites every limit to its fitted value; `pnpm size:fit <name>` does one package.

**Options.**

- **Fit and enforce** — chosen.
- **Fit once and only report** — rejected: limits drift.

**Consequences.**

- A change that makes an entry bigger or smaller fails `check:package` until `pnpm size:fit` is run and the new limits are committed, so every size change shows in the diff.
- `size-limit --json` floors the parsed limit (a written 2.01 kB can read as 2009), so the script rounds it to the 10-byte step before comparing; the fit is the smallest multiple of 10 B with `98 * limit >= 100 * size`.
- A new package from the generator runs `pnpm size:fit <name>` after its first build.

<h3 id="d-006">⚖️ D-006 · CI runs on every pull request, and on every push to a branch that publishes</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "do the checks on merging with production and release branches as well" · supersedes [D-004](#d-004)

**Source.** The Owner wrote: "do the checks on merging with production and release branches as well".

**Context.** A change to a package must be checked before it merges, and a check that only the author runs is not a check. A release publishes from `production` and from a `release/**` branch, and the `ci` badge of a README reads the status of a branch, which only a run on that branch gives.

**Decision.** `.github/workflows/ci.yml` runs on every pull request into `develop`, `beta`, `production` or a `release/**` branch, and on every push to `production` and to a `release/**` branch. The required jobs are `lint-and-typecheck`, `test` and `build-and-check-packages`. The last one builds, then runs publint, attw and the size limits per package, and the pack check. A pull request into `develop` checks the affected packages; one into `beta`, `production` or a release branch, and every push, checks every package. The optional jobs `review-dependencies` and `preview-packages` run on pull requests only.

**Options.**

- **Pull requests, and pushes to the branches that publish** — chosen.
- **Pull requests only** — rejected: the commit that publishes has no results of its own, and the badge has no status to show.
- **Pushes to `develop` too** — rejected: nothing publishes from it, and its pull request already ran the checks.
- **Checks only on a laptop** — rejected: nothing stops a red change from merging.

**Consequences.**

- A push to `develop` or `beta` does not rerun CI.
- Two pull requests that each fit a size limit can overflow it together on `develop`; the next full run catches it.
- [D-005](#d-005) fits the size limits exactly.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- 🟠 **Q-001 — Should the top-down order of a package's functions be checked by a script?** Raised 2026-12-18. Default applied: no; it stays a reviewer's read, because a script for it would be a new tool.
- 🟠 **Q-002 — Which platform's sizes are authoritative for `pnpm size:fit`?** Raised 2026-12-18. Built sizes can differ by a few bytes between Windows and Linux. Default applied: the result of `check:package` in CI, which runs on `ubuntu-latest`, decides; refit with `pnpm size:fit` when CI reports a limit that is not fitted. Only the Owner can name a different authority.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

No tasks yet.

<!-- END GENERATED tasks -->
