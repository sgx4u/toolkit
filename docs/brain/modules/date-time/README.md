---
id: date-time
type: module
code: [packages/date-time/]
graph: [dir:packages/date-time]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🗓️ Date Time 🗓️</h1>

<h3 align="center">Dates, durations, intervals, business time, holidays, time zones, recurrence, cron, and English date phrases.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/date-time`](../../../project/date-time/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Verification status](#verification)
- [History](#history)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers create, compare, format and parse dates, and work with durations, intervals, business days, holiday rules, time zones and opening hours, importing recurrence, cron, natural language, astronomy and country holidays only when they need them.

1. Invalid data returns `undefined` and `is*` returns `false`; a throw is reserved for programming mistakes such as an unknown unit or an unusable time zone.
2. A function takes one value, or one flat object with options as fields; `createDateTime(config)` binds `timeZone`, `locale`, week rules, working days, business hours, `disambiguation`, `now` and holidays into every root function.
3. Boundaries, cron and business hours stay right across clock changes (#152); the test suite runs in seven time zones.
4. Seven subpaths keep rarely used parts out of the root bundle: recurrence, cron, natural-language, astronomy and the India, United States and United Kingdom holiday lists.

**Done when:** [T-001](./T-001-verify-date-time.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/date-time`](../../../project/date-time/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/date-time/package.json      name @sgx4u/date-time, exports, scripts
packages/date-time/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/date-time/FUNCTIONS.md      one row per export, with a link to its guide
packages/date-time/README.md         what it is, install, usage and the full list of exports
packages/date-time/vitest.config.ts  tests and the coverage threshold
packages/date-time/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/date-time` — dates, durations, intervals, business time, time zones, formatting and parsing, holidays and the `createDateTime` factory.
- `@sgx4u/date-time/recurrence` — recurrence rules (RFC 5545 style): parse, describe, list occurrences.
- `@sgx4u/date-time/cron` — cron expressions: parse, describe, match, next and previous runs.
- `@sgx4u/date-time/natural-language` — English date phrases: `parseNaturalDate`, `parseNaturalDateRange`, `findDatesInText`.
- `@sgx4u/date-time/astronomy` — sunrise, sunset and moon phase.
- `@sgx4u/date-time/holidays/india` — Indian holiday rules and lists.
- `@sgx4u/date-time/holidays/united-states` — United States holiday rules and lists.
- `@sgx4u/date-time/holidays/united-kingdom` — United Kingdom holiday rules and lists.

Areas of the code, as they appear in the README: Dates and parts, Durations and intervals, Business days and hours, Time zones, Formatting and parsing, Holidays, Recurrence, cron, natural language and astronomy.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ `@sgx4u/retry` depends on this package. Run their tests as well when a function here changes.
- Its time-zone tests run through `pnpm --filter @sgx4u/date-time test:zones`, which CI runs as the `test-time-zones` job.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions in [verification](../verification/README.md#decisions) also govern this package: [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. The six below were recommended in the package review of 2026-12-12, and the Owner answered: "go ahead with all seven recommendations and the split". The seventh was about size budgets: merge duplicates first, then raise only what still does not fit.

<h3 id="d-001">⚖️ D-001 · A recurrence rule skips a month or year without its day</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the package review chat

**Context.** A monthly rule from the 31st moved to 28 February. The package says it follows RFC 5545, and that rule skips the month.

**Decision.** A rule skips a period that does not have the day.

**Options.**

- **Skip the period** — chosen. It is the RFC rule.
- **Move to the last day of the month** — rejected. It was the old behaviour and it is not RFC 5545.

<h3 id="d-002">⚖️ D-002 · Every step is counted from the start</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the package review chat

**Context.** Monthly steps from 31 January gave 29 February and then 29 March, because each step started from the one before.

**Decision.** Step `n` is the start plus `n` steps, so the list gives 29 February and then 31 March.

**Options.**

- **Count from the start** — chosen. A short month changes only its own step.
- **Count from the step before** — rejected. Dates drift after a short month.

<h3 id="d-003">⚖️ D-003 · Bad data returns `undefined`, and bad options throw</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the package review chat

**Context.** `sortDates` returned `undefined` for a bad date while `getLatestDate` threw.

**Decision.** Bad data, and a result outside the range of `Date`, returns `undefined`; an `is*` function returns `false`. A bad option or a wrong argument shape throws.

**Options.**

- **`undefined` for data, throw for options** — chosen. One rule for the whole package.
- **A choice per function** — rejected. A caller cannot tell which functions need a guard.

<h3 id="d-004">⚖️ D-004 · A difference has weeks only when the caller asks for them</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the package review chat

**Context.** `differenceAsDuration` gave `{ weeks: 3, days: 1 }` for 22 days.

**Decision.** Weeks appear only when the caller names the unit.

**Options.**

- **Only when asked** — chosen. `Temporal` does the same.
- **Weeks by default** — rejected. It was the old behaviour.

<h3 id="d-005">⚖️ D-005 · The cron and recurrence describers cover every part of a rule</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the package review chat

**Context.** Some parts were left out of the text, so `*/5 * * * *` read as "At every minute".

**Decision.** The text covers every part the rule sets. The cost is more code.

**Options.**

- **Cover every part** — chosen. A wrong sentence is worse than none.
- **Leave parts out** — rejected. The text is smaller to build and can be wrong.

<h3 id="d-006">⚖️ D-006 · Hours that cross midnight stop there when the next day is closed</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the package review chat

**Context.** A Monday shift from 22:00 to 06:00 ran on into a closed Tuesday for business hours, while opening hours stopped.

**Decision.** Both stop at midnight when the next day is closed: a holiday or a day outside `workingDays` for business hours, and a date in `closures` for opening hours. A weekday that has no opening hours of its own is not a closure, so the hours of the evening before run to their end.

**Options.**

- **Stop at midnight** — chosen. Both functions agree and a closed day stays closed.
- **Run on into the closed day** — rejected. It was the old behaviour of business hours only.

<br />

<h2 id="verification">🔍 Verification status</h2>

🟡 **Partly verified.** [T-001](./T-001-verify-date-time.md) holds the checklist. Everything a person can check without the shared scripts was checked on 2026-12-12: coverage is 100% on lines, branches, functions and statements and the threshold holds it there, the guides, JSDoc and `FUNCTIONS.md` agree, the property tests passed at 100 times the usual runs, and every entry answers correctly in headless Chrome.

Known gaps:

- Two boxes are open: the run of `pnpm verify:package`, and the list of functions for the shared options helper. Both tools exist since [verification/T-003](../verification/T-003-behaviour-checks.md).
- Most functions take one arguments object and answer a wrong one with `undefined`, or with the engine's own `TypeError` for `null` and `undefined`. Only the `create*` factories reject it with the shared error (V-6).

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (17 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                                 |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2026-11-25 | [#29](https://github.com/sgx4u/toolkit/pull/29)   | Add @sgx4u/date-time with isValidDate                                                                 |
| 2026-11-28 | [#31](https://github.com/sgx4u/toolkit/pull/31)   | feat(date-time): build the date, time, and calendar library                                           |
| 2026-11-28 | [#37](https://github.com/sgx4u/toolkit/pull/37)   | fix(date-time): stop slow next-occurrence and zone scans                                              |
| 2026-11-30 | [#50](https://github.com/sgx4u/toolkit/pull/50)   | refactor(date-time): bring @sgx4u/date-time up to package standards                                   |
| 2026-11-30 | [#54](https://github.com/sgx4u/toolkit/pull/54)   | Fix load-sensitive date-time business-day test timeouts                                               |
| 2026-11-30 | [#56](https://github.com/sgx4u/toolkit/pull/56)   | refactor(date-time): improve @sgx4u/date-time code quality                                            |
| 2026-11-30 | [#71](https://github.com/sgx4u/toolkit/pull/71)   | Align date-time comments with the actual invalid-input contracts                                      |
| 2026-11-30 | [#80](https://github.com/sgx4u/toolkit/pull/80)   | Make findClosestDateIndex throw on invalid dates, matching findClosestDate                            |
| 2026-11-30 | [#84](https://github.com/sgx4u/toolkit/pull/84)   | Tighten date-time tests around edges, converters, and leftover coverage cases                         |
| 2026-11-30 | [#92](https://github.com/sgx4u/toolkit/pull/92)   | Expand yearly BYYEARDAY to the named days of the year                                                 |
| 2026-11-30 | [#94](https://github.com/sgx4u/toolkit/pull/94)   | Round Julian Date conversion to the nearest millisecond                                               |
| 2026-12-01 | [#109](https://github.com/sgx4u/toolkit/pull/109) | fix(date-time): throw errors in one expected-received shape                                           |
| 2026-12-03 | [#134](https://github.com/sgx4u/toolkit/pull/134) | Label Dates by their date slot in error messages, and give @sgx4u/internal the function-folder layout |
| 2026-12-03 | [#152](https://github.com/sgx4u/toolkit/pull/152) | fix(date-time): keep boundaries, cron, and business hours right across clock changes                  |
| 2026-12-03 | [#153](https://github.com/sgx4u/toolkit/pull/153) | refactor(date-time): order time zone, calendar, and shared helpers callers first                      |
| 2026-12-03 | [#154](https://github.com/sgx4u/toolkit/pull/154) | refactor(date-time): order pattern, natural-language, and recurrence helpers callers first            |
| 2026-12-03 | [#177](https://github.com/sgx4u/toolkit/pull/177) | refactor(date-time): define arithmetic, business, and cron helpers after their callers                |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                             | Task                    | Depends on         | Status  |
| ---------------------------------------------- | ----------------------- | ------------------ | ------- |
| [date-time/T-001](./T-001-verify-date-time.md) | Verify @sgx4u/date-time | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
