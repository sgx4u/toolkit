---
id: verification
type: module
code: [scripts/, config/vitest-config/]
graph: [dir:scripts]
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🔍 Verification 🔍</h1>

<h3 align="center">The one checklist that says a package is good to go, what already runs by itself, and the work to make the rest run by itself.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Where this came from.** The checklist is what a reviewing agent and the Owner applied by hand to six packages on 2026-12-03 (boolean, india, contrast, to-markdown, llm-json, redact), written down once so no agent invents it again. The six are **verified**: their tasks are `done` and nobody redoes them from scratch.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Checklist](#checklist)
- [What is automated](#automation)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Open questions](#open-questions)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Every package in the toolkit passes the same checks, and as many of them as possible run by one command, so "verified" means the same thing everywhere and an agent cannot skip a step.

1. **One command.** `pnpm verify:package <name>` runs every automatic check on one package and prints a pass or fail line for each checklist item.
2. **Written rules are checked.** Layout, names, `type` over `interface`, and exports against guides and `FUNCTIONS.md` rows are checked by script, with a baseline so existing gaps do not block unrelated work.
3. **Behaviour is checked the same way everywhere.** The options-reject-arrays contract, the large two-seed property run and a real-browser run share one helper or script.
4. **Each package gets a verdict.** Every package that is not yet verified has one task, `<pkg>/T-001`, that runs all of the above, fixes the package and records the result.

**Out of scope:** any change to a package's runtime behaviour or public API (renames under D-001 and D-002 are the only exception, and the Owner sees each); publishing; new release automation; `@sgx4u/codemap` (its own module).

**Done when:** tasks T-001 to T-003 are `done`, every package task is `done`, and `pnpm verify:package` passes for all of them from a fresh checkout.

<br />

<h2 id="checklist">☑️ Checklist</h2>

The seven phases the Owner reviewed each package in, in order:

1. **Layout and standards** — the folder and file layout, `.js` import specifiers, type-only imports, top-down order, universal runtime (V-1).
2. **Code quality** — read every file for defects, duplicate logic, unreachable code and simpler ways (V-2, V-12).
3. **Comments** — JSDoc complete and true (V-3).
4. **Docs** — guide, JSDoc and `FUNCTIONS.md` agree; links resolve; README matches the code (V-4).
5. **Tests** — behaviour, edge cases, property tests, 100% coverage with the threshold at 100 (V-6, V-7, V-8).
6. **Names and types** — abbreviations as words, `type` over `interface` (V-5).
7. **Checks** — lint, typecheck, build, package checks, sizes, Node 22.12.0 and time zones (V-9, V-10).

Then the **Final gate**, after merge: CI on the merge commit, a fresh-checkout re-run of every check, the merged lines reread, and a headless Chrome run of each entry (V-11, V-13).

The same list as numbered checks (V-1 to V-14), with where each came from and how it is, or will be, automatic:

| ID   | Check                                                                                                                                                                                                                                                                                | Source                                                                                                             | Automated today?                                                                                                                                                                                                                                                                                                                             | How it becomes automatic                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| V-1  | Layout and house rules: one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`; a barrel `index.ts` that only re-exports; relative imports end in `.js`; `import type` for types; top-down declarations; universal runtime (no `node:` imports in a universal package) | Owner review phase 1 in the verification review chat; `sgx4u-package-development` and `package-development` skills | Partly. ESLint, `tsc` and Prettier catch imports, type imports and the runtime rule. `scripts/check-package-rules.mjs` checks the folder layout, the barrels and the `.js` endings. Top-down order is not checked.                                                                                                                           | Top-down order stays a reviewer's read ([Q-001](#open-questions))                |
| V-2  | Code quality read: defects, duplicated logic, unreachable branches, a simpler way, in the order of the `reviewing-code` skill                                                                                                                                                        | Owner review phase 2                                                                                               | No. A reader's job.                                                                                                                                                                                                                                                                                                                          | Stays manual by design                                                           |
| V-3  | Comments and JSDoc: every export has complete JSDoc with `@throws` where it throws, and no stale comment                                                                                                                                                                             | Owner review phase 3                                                                                               | Partly. `scripts/check-package-rules.mjs` checks that every exported value has a JSDoc block.                                                                                                                                                                                                                                                | The content stays a read                                                         |
| V-4  | Docs agree: the function guide, the JSDoc and the `FUNCTIONS.md` row say the same thing; every export has a guide and a row; every link in the package's docs resolves                                                                                                               | The reviewing agent on #195 and the "Before finishing" list of `sgx4u-package-development`                         | Partly. `scripts/check-links.mjs` resolves links (and runs in `pnpm check`). `scripts/check-package-rules.mjs` checks that every exported value has a guide and a row. Whether they say the same thing is not checked.                                                                                                                       | The content stays a read                                                         |
| V-5  | Names: abbreviations are ordinary words ([D-001](#d-001)); public shapes are `type` aliases ([D-002](#d-002))                                                                                                                                                                        | Owner decisions of 2026-12-03                                                                                      | Yes for exported names and for `interface`: `scripts/check-package-rules.mjs`, with the known findings in a baseline. Option names are not checked.                                                                                                                                                                                          | Each verify task empties its package's entries in `scripts/verify-baseline.json` |
| V-6  | Every function that takes an options object rejects arrays, `null` and other non-objects with the same expected-received error                                                                                                                                                       | The reviewing agent on #195, #196, #197 and #201 (boolean, contrast, redact)                                       | Partly. `assertOptionsContract` in `@sgx4u/vitest-config` checks it, and `boolean`, `contrast` and `redact` use it.                                                                                                                                                                                                                          | Each verify task adds its package's list of functions ([Q-002](#open-questions)) |
| V-7  | Tests and coverage: all pass, 100% lines, branches, functions and statements, and the threshold itself set to 100 so it cannot slip back                                                                                                                                             | The reviewing agent on #197, #198, #199, #201                                                                      | Partly. Vitest runs with coverage in CI on every package, but thresholds range from 90/84 to 100 and only some packages enforce 100.                                                                                                                                                                                                         | T-001 prints every package's threshold; each verify task raises its own to 100   |
| V-8  | Property tests use a committed seed, and a large run (about 100 times the usual number of runs) with that seed and a fresh seed finds nothing                                                                                                                                        | The reviewing agent's final gate on #200                                                                           | Partly. Seeded property tests run in CI; `pnpm verify:package <name> --fuzz` does the large run with both seeds. A property without a committed seed still draws a new one on each run.                                                                                                                                                      | Each verify task runs it, and gives its properties a committed seed              |
| V-9  | Static and package checks: `lint --max-warnings 0`, `typecheck`, `build`, `publint`, `attw` (node16 profile), `size-limit` under its limits with about 2% headroom, and no limit raised without a reason                                                                             | The reviewing agent on #187 to #189; the Owner's answer of 2026-12-03 ([D-004](#d-004))                            | Mostly. `ci.yml` runs all of these on every package on every push to `develop`. Headroom is reported by `pnpm verify:package`, not enforced. Since 2026-12-10 every package keeps its size budget in one `size-limit.config.js`, read with `--config`, and `scripts/check-package-rules.mjs` fails when a package declares it anywhere else. | T-001 reports headroom per entry                                                 |
| V-10 | Runtime floor: built packages run on the oldest supported Node (22.12.0) and the current Node, and `date-time` passes in all seven time zones                                                                                                                                        | [D-004](#d-004); `scripts/test-time-zones.mjs`                                                                     | Yes. CI jobs `test-node-22-12` and `test-time-zones`.                                                                                                                                                                                                                                                                                        | Nothing missing                                                                  |
| V-11 | A real browser: the built ESM of every entry loads and answers correctly in headless Chrome                                                                                                                                                                                          | The reviewing agent's final gate on #195 to #201                                                                   | Yes, on a machine with Chrome: `pnpm browser:smoke <name>`, and `pnpm verify:package` runs it too. Not in CI.                                                                                                                                                                                                                                | A CI job waits for the Owner ([Q-004](#open-questions))                          |
| V-12 | Reuse: the package uses another `@sgx4u` package where that costs no unaffordable size, instead of copying code                                                                                                                                                                      | Owner review phase 2; the `internal` package exists for this                                                       | No.                                                                                                                                                                                                                                                                                                                                          | Stays manual by design                                                           |
| V-13 | Final gate on merged code: CI green on the merge commit (including the checks that run only on push), then a fresh-checkout re-run of V-7 to V-11, then the merged lines reread                                                                                                      | The reviewing agent's final gate, after each merge                                                                 | Partly. CI runs on push; `pnpm verify:package <name>` runs V-7, V-9, V-10 and V-11, and the scripted parts of V-1, V-3, V-4 and V-5, on a fresh checkout, and V-8 with `--fuzz`.                                                                                                                                                             | T-001 adds `pnpm verify:package <name>`, which runs V-7 to V-11 in one command   |
| V-14 | Stop rule: a package is good to go when it is stable and good enough by today's standards, usually after two or three review passes, not when nothing more could be changed ([D-003](#d-003))                                                                                        | Owner, 2026-12-03                                                                                                  | Not a check.                                                                                                                                                                                                                                                                                                                                 | Process rule, written into every verify task                                     |

**Verified packages** (do not redo): [`boolean`](../boolean/T-001-verify-boolean.md), [`india`](../india/T-001-verify-india.md), [`contrast`](../contrast/T-001-verify-contrast.md), [`to-markdown`](../to-markdown/T-001-verify-to-markdown.md), [`llm-json`](../llm-json/T-001-verify-llm-json.md), [`redact`](../redact/T-001-verify-redact.md).

<br />

<h2 id="automation">🤖 What is automated</h2>

**Already automated:**

- `pnpm lint` (which includes the Prettier check), `pnpm typecheck`, `pnpm test` (with coverage) and `pnpm check` (which builds) for every package, in CI on pull requests into `develop`, `beta`, `production` and `release/**`.
- `publint`, `attw` (node16) and `size-limit` for every package through `check:package`, plus `scripts/check-pack.mjs` and `scripts/check-links.mjs`, `turbo boundaries` and `sherif`, in `pnpm check`.
- `pnpm verify:package <name>` runs V-7, V-9 and V-10 on one package, or on every package without a name, and prints the coverage threshold and the size headroom (T-001).
- `scripts/check-package-rules.mjs` checks the file layout, the barrels, the `.js` endings, names (D-001), `type` over `interface` (D-002), the JSDoc block, guide and `FUNCTIONS.md` row of each export, and the place of the size budget. It runs in `pnpm lint:repo`, so in `pnpm check` and in CI, and `pnpm verify:package` reports it under V-1, V-3, V-4, V-5 and V-9 (T-002).
- `assertOptionsContract` in `@sgx4u/vitest-config` checks that functions reject options that are not an object (V-6), in the packages whose tests list them (T-003).
- `pnpm verify:package <name> --fuzz` runs the property tests at 100 times their usual number of runs, with the committed seeds and with a fresh one (V-8). `FUZZ_RUNS` and `FUZZ_SEED` do the same for one run of `vitest` (T-003).
- `pnpm browser:smoke <name>` loads each built entry in headless Chrome and makes one call from `scripts/browser-smoke.json` (V-11). A new entry without a call fails a script test. It skips without Chrome and is not in CI (T-003).
- A Node 22.12.0 job (`test-node-22-12`) and the seven-time-zone job for `date-time` (`test-time-zones`).
- The protected-files check for pull requests from outside contributors.

**Missing, and which task adds it:**

- Coverage thresholds that are 100 everywhere: on 2026-12-12 they are 100 in 11 packages, 95/90 in 4 and 90/84 in 3 (`pnpm verify:package` reports them, each verify task fixes its own).
- About 2% size headroom on every entry: the command reports it, each verify task fixes its own.
- The known findings in `scripts/verify-baseline.json`: 220 in 11 packages on 2026-12-12. Each verify task empties its own package.
- A direct start of the scripts on Windows: `node scripts/verify-package.mjs` fails there, because `scripts/pnpm-process.mjs` quotes `pnpm` wrongly for `cmd.exe` when `npm_execpath` is not set. `pnpm verify:package` works.
- The list of functions for the options contract (V-6) in every package but `boolean`, `contrast` and `redact`, and a committed seed in every property test (V-8). Each verify task adds its own.
- Manual by design: option names under D-001, top-down order (V-1), the code read (V-2), the comment read (V-3, in part), reuse (V-12) and the stop rule (V-14).

> [!IMPORTANT]
> **Calibration, not redoing.** On 2026-12-12 `pnpm verify:package <name> --fuzz` ran once on each of the six verified packages, without reviewing them again. Four pass. The large property run fails in `to-markdown` and `redact`, and each has a new task: [to-markdown/T-002](../to-markdown/T-002-empty-link-property.md) and [redact/T-002](../redact/T-002-literal-placeholder.md). The `done` verify tasks stay `done`. The results are in [T-003](./T-003-behaviour-checks.md#progress).

<br />

<h2 id="code">🧩 Code</h2>

```text
scripts/verify-package.mjs               T-001   runs the checks and prints a report per checklist item
scripts/check-package-rules.mjs          T-002   layout, names, interface, exports against docs rows
scripts/verify-baseline.json             T-002   the known gaps per package; a verify task empties its own
scripts/browser-smoke.mjs                T-003   loads each built entry in headless Chrome
scripts/browser-smoke.json               T-003   one call and its result per entry
scripts/workspace-packages.mjs           T-003   lists and selects packages, shared by the two commands
config/vitest-config/src/…               T-003   shared helpers: options contract, fuzz runs
package.json                             T-001   the verify:package script, and browser:smoke (T-003)
```

<br />

<h2 id="rules">📏 Rules</h2>

- Tests and scripts only. A task in this module changes no package's runtime code or public API.
- `scripts/**`, the root `package.json` and `config/**` are protected paths. The author `sgx4u` is exempt from the check, so the pull request names each protected file it changes and the Owner reads those diffs.
- Scripts are written for Windows and Linux: start other commands through `scripts/pnpm-process.mjs`, not a Unix shell.
- A new rule lands with a baseline, never with a red build for the code that already exists.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Repo-wide in effect, kept here because they define what verified means. Each is quoted from the Owner's own message in the verification review chat of 2026-12-03, or from the question card he answered there. The older decision rule in [I-11](../../product.md#invariants) says agents write decisions only as `proposed`; these four follow the template instead, which records a decision the Owner already made as `accepted` with his words. Retracting any of them is the Owner's call.

<h3 id="d-001">⚖️ D-001 · Abbreviations are written as ordinary words in names</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-03, by the Owner in the verification review chat

**Source.** The Owner wrote: "update the name casing to standard [rule] as you just suggested. For the name casing give the whole repo a check, after finalizing the current review of the package."

**Context.** The packages mixed styles, for example `isPAN` in `india` and ordinary-word names elsewhere. The reviewing agent proposed one rule and the Owner agreed, and then asked for the whole repository to be checked once the current review is done.

**Decision.** Write an abbreviation as an ordinary word in every position: `parseJson`, `isPan`, `baseUrl`, `RgbColor`, `sanitizeHtml`, `toOpenAiTool`. This covers function, type and option names. A package that keeps all-capital abbreviations is not verified.

**Options.**

- **Words everywhere** — chosen. One rule, no per-acronym list to remember.
- **Keep acronyms in capitals** — rejected in favour of one rule with no list of exceptions.

**Consequences.**

- The six verified packages were renamed in #202 to #205 and #201. The static scan of 2026-12-10 found no capital-run names in them.
- Packages not yet verified still export 70 names with a capital run, by the static scan of 2026-12-10: `number` 2, `object` 15, `retry` 1, `sanitize` 1, `string` 45 and `tool-schema` 6. Each verify task renames its own, as a visible rename the Owner sees in the pull request ([Q-003](#open-questions)).
- `scripts/check-package-rules.mjs` enforces the rule for exported functions, values and types, so its baseline also lists 48 type names. Option names stay a reviewer's read.
- `date-time` had 17 such names; #264 renamed them. The `array` README states this rule since #244.

<h3 id="d-002">⚖️ D-002 · Public shapes are `type` aliases, not `interface`</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-03, by the Owner in the verification review chat

**Source.** The Owner wrote: "Update the public types to types instead of interface if there isn't any negative effects of that"

**Context.** The reviewing agent found that `type` and `interface` mixed across packages. The Owner agreed to switch, on the condition that it has no negative effect.

**Decision.** Declare public object shapes with `type` instead of `interface`, as long as that has no negative effect (the Owner's condition). A package that keeps an `interface` says why in a comment next to it.

**Options.**

- **`type` aliases** — chosen.
- **`interface`** — no longer the default.

**Consequences.**

- Packages still holding `interface` on 2026-12-10: `chunk` 19, `india` 1, `llm-json` 1, `sanitize` 6, `tool-schema` 23, `unicode-guard` 14. The verified `india` and `llm-json` each keep one; T-002 lists them as known findings, because no comment next to them gives a reason. Whether they are exceptions is for the Owner.
- `scripts/verify-baseline.json` is the current list since 2026-12-12. `chunk` has none left. The script also counts an `interface` inside a namespace, so `india` and `llm-json` show 7 each for one Standard Schema declaration, and `tool-schema` shows 27.

<h3 id="d-003">⚖️ D-003 · A package is done when it is stable and good enough, not when nothing could change</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-03, by the Owner in the verification review chat

**Source.** The Owner wrote: "our goal is to reach a point that is stable and good enough given today's standards and requirements. Maybe it will take 2-3 iterations but it should not be stuck in a loop with infinite changes."

**Context.** Reviews of the first packages kept finding smaller and smaller things. The Owner set a stopping rule, and added that code should not change only because a review was asked for.

**Decision.** Review in passes. Change something only when it is wrong, unsafe, against a written rule or clearly worse than the alternative. Stop after two or three passes with nothing left in those groups. Leave an edge case alone when the options already cover the common case and let the caller adjust the rest.

**Options.**

- **Good enough, in two or three passes** — chosen.
- **Keep going until nothing can be improved** — rejected: it never ends.

**Consequences.**

- Every verify task ends with a stop-rule box. A reviewer may leave a finding in the Handoff instead of fixing it, with the reason.

<h3 id="d-004">⚖️ D-004 · CI checks every package, with size headroom and a Node 22.12.0 job</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-03, by the Owner in the verification review chat

**Source.** The Owner answered a question card by selecting all four options:: "Set ~2% headroom on tight size limits · Fix CI to check all packages on develop · Delete the stale string reorder branch · Add a Node 22.12.0 CI job"

**Context.** The reviewing agent raised four findings after the first packages, and the Owner answered by choosing all four options on a question card.

**Decision.** CI runs the package checks for every package on every push to `develop`, size limits keep about 2% headroom, a job runs the built packages on Node 22.12.0, and the stale branch is deleted.

**Options.**

- **All four** — chosen.

**Consequences.**

- The jobs exist (#187 to #189). Headroom is still a manual read, which T-001 turns into a report.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- 🟠 **Q-001 — Should the layout and top-down order of a package's files be checked by a script?** Raised by `verification/T-002` on 2026-12-10. Default applied: Layout and barrel are checked; top-down order stays a reviewer's read, because a script for it would be a new tool.
- 🟠 **Q-002 — Where does the shared test helper for "options reject arrays" live?** Raised by `verification/T-003` on 2026-12-10. Default applied: In `config/vitest-config`, which already ships test helpers to every package, and not in `internal`, whose code is inlined into published packages.
- 🟠 **Q-003 — May a verify task rename public names (D-001) and change `interface` to `type` (D-002) while nothing has been published?** Raised by `verification/T-002` on 2026-12-10. Default applied: Yes, as ordinary pull requests that say so in their description. The Owner sees each one.
- 🟠 **Q-004 — Does the browser smoke run in CI, or only on a laptop?** Raised by `verification/T-003` on 2026-12-10. Default applied: Laptop only. The script skips with a message when no Chrome is found. Adding a CI job touches `.github/workflows/ci.yml`, a protected file, so it waits for the Owner.
- 🟠 **Q-005 — Should `verification` or `codemap` be the first module the next-task rule searches?** Raised by `verification/T-001` on 2026-12-10. Default applied: `codemap` stays first in [Modules](../../README.md#modules). When the Owner names the module `verification`, the rule searches only that one.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                      | Task                                                                | Depends on         | Status   |
| ------------------------------------------------------- | ------------------------------------------------------------------- | ------------------ | -------- |
| [verification/T-001](./T-001-verify-package-command.md) | One command runs every automatic check on one package               | —                  | 🟢 ready |
| [verification/T-002](./T-002-static-rules-check.md)     | Check the written rules by script: layout, names, docs rows         | verification/T-001 | ⬜ todo  |
| [verification/T-003](./T-003-behaviour-checks.md)       | Shared behaviour checks: options contract, fuzz runs, browser smoke | verification/T-002 | ⬜ todo  |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
