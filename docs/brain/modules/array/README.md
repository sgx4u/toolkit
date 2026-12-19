---
id: array
type: module
code: [packages/array/]
updated: 2026-12-19
---

<div align="center">
<h1 align="center">📦 Array 📦</h1>

<h3 align="center">Immutable array helpers for everyday data work.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **112 functions, version 1.0.0, published on npm.** The package's own README lists every function, and its `FUNCTIONS.md` lists them with their summaries; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/array`](../../../project/array/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers copy, group, sort, diff and sample arrays without ever mutating the input, and trust the types to say what a call takes and returns.

1. No function mutates an input, and every array result is a new array.
2. A function takes what its types say and returns the plain result. `undefined` is in a return type only where an in-type input has no answer, such as the mean of an empty array ([D-001](#d-001)).
3. An in-type value a function cannot use, such as a size of `0`, a negative count or a fractional index, throws `RangeError` as `<functionName>: <argument> must be <requirement>, received <value>`, or has a documented natural result.
4. A call may create at most 1,000,000 items (or result arrays) from a count the caller passes; one more throws `RangeError` as `<functionName>: the call would create more than 1000000 items`, before anything is built. For `padArrayStart` and `padArrayEnd` the count is the items added. `createWindows` and `getWindowAggregates` have no limit.
5. A function that needs nothing but an array takes the bare array; one that needs more takes one flat object; when every other field is optional it takes both. `createRange` also takes a bare number: `createRange(3)` is `createRange({ end: 3 })`.
6. Equality is SameValueZero unless the caller passes `equals`, which gets the item from the earlier input as `left`. `by` is one property key or a function, and a dotted string is one property name.
7. One entry point, `@sgx4u/array`, with tree-shakeable named exports that take their options on each call ([D-003](#d-003)), and no dependencies.

**Out of scope:** Deep paths such as `"address.city"` (one property name) and a function that only wraps one built-in ([D-002](#d-002)).
**Done when:** the package passes `pnpm check` and its docs match the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/array/package.json      name @sgx4u/array, one export ".", scripts
packages/array/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts
packages/array/src/types/        shared types: equals, iteratee, number-source, page, patch, sort
packages/array/src/utils/        helpers two or more functions share
packages/array/src/limit-sweep.test.ts   the limit sweep: every export called with awkward in-type values
packages/array/FUNCTIONS.md      one row per export: the name linked to its source and the JSDoc summary
packages/array/README.md         what it is, install, usage, conventions and the list of exports
```

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: one folder per function with its `.ts` and `.test.ts`, and `.type.ts` when it has a public type, JSDoc on every function written to the [Function documentation](../../../../CONTRIBUTING.md#function-documentation) standard, a row in `FUNCTIONS.md` (`pnpm functions` writes it), declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`. Size limits are fitted under [verification/D-005](../verification/README.md#d-005).
- A change a caller can notice carries a changeset ([`.changeset/README.md`](../../../../.changeset/README.md)). Do not bump the version, publish, tag or edit `release.yml`.
- A function trusts its types ([D-001](#d-001)): no `typeof` or `Array.isArray` guard on a typed argument. The only places a function looks at the kind of its argument are the bare-array form, which `readArrayArguments` and `readArraysArguments` in `utils/arguments.util.ts` tell from the flat object, and `createRange`'s bare number.
- A function that does arithmetic (`getSum`, `getMean`, `getMedian`, `getProduct`, `getRunningTotals`, `getVariance`, `getStandardDeviation`, `getPercentile`, `binItems`) takes `NumberSourceType` (`types/number-source.type.ts`): an array of numbers, or any array with a `by` that reads a number. `readNumbers` in `utils/numbers.util.ts` reads them.
- No function handles exotic input: `NaN` in data, `-0`, infinities, sparse-array holes, unsafe integers, objects from another realm, or an array changed during a call.
- No function mutates an input, and every array result is a new array.
- Every export has one ordinary argument in `src/limit-sweep.test.ts`. The sweep calls it with an emptied array, zero, a negative, a fraction and one past the size limit, on frozen input, and accepts only a result or the package's own `RangeError`. Every review runs this same sweep, so two reviews probe the same inputs.
- A choice about one function is a `@decision` line in that function's JSDoc ([Function documentation](../../../../CONTRIBUTING.md#function-documentation)), not a Rule here. A Rule and a `@decision` line are decided: only the Owner changes one.
- A count or index the function cannot use goes through the `assert*` helpers in `utils/number.util.ts`, so the message keeps its shape.
- A call that creates items or result arrays from a count goes through `assertResultCount` in `utils/result-limit.util.ts` first. `padArrayStart` and `padArrayEnd` pass the items they add, not the length of the result. `createWindows` and `getWindowAggregates` do not use it.
- `equals` always gets the earlier input's item as `left`. Without `equals`, `utils/equality.util.ts` and `utils/comparison.util.ts` give SameValueZero; with both `by` and `equals`, the function's JSDoc says which wins.
- Every sort, merge and sorted search compares through `utils/sort.util.ts` and takes the same `direction`, `locale`, `numeric`, `sensitivity` and `nulls`, so an array `sortBy` returned can be searched with the same options. An invalid `locale` throws the engine's own `RangeError` (`Invalid language tag: ...`), which is not wrapped in a package message.
- `createRange` and `binItems` build their numbers from whole numbers at the decimal scale of their inputs (`utils/decimal.util.ts`), so `0.1 * 3` is `0.3`. The aggregates use plain floating point. Variance and standard deviation are the sample ones unless `sample: false` is passed.
- The async helpers run through `runPool` in `utils/async-pool.util.ts`: results in input order, `concurrency`, `stopOnError` and `signal` respected, failures collected in input order. `someAsync`, `everyAsync` and `findAsync` resolve early. `reduceAsync` runs its steps one at a time.
- Random functions take `seed` or `random`, and `seed` wins. A seed gives the same sequence in every version, so changing `utils/random.util.ts` is a breaking change.
- `applyArrayPatch` takes the `equals` its patch was built with.
- A function that takes a callback over rows passes it one array, never a spread (`unzipWith`).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions that govern this package live in [verification](../verification/README.md#decisions).

<h3 id="d-001">⚖️ array/D-001 · Functions take what their types say and return the plain result</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "Plain result"

**Source.** The Owner chose "Plain result".

**Context.** Checking every argument at run time costs bytes on every call and makes the types and the runtime two sets of rules.

**Decision.** A function takes what its types say and returns the plain result. A value that is in its type but that it cannot use throws `RangeError` with the message `<functionName>: <argument> must be <requirement>, received <value>`, or has a documented natural result. `undefined` is in a return type only where an in-type input has no answer.

**Options.**

- **Plain result** — chosen. One set of rules, smaller code, and a wrong call is a compile error.
- **Check every argument at run time** — rejected: bytes on every call, and the types would promise calls the runtime refuses.

**Consequences.**

- A caller with unchecked data narrows it first.

<h3 id="d-002">⚖️ array/D-002 · The package holds utilities that add something over the language</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "We are providing good utility functions, not replacement for existing built in solutions"

**Source.** The Owner wrote: "We are providing good utility functions, not replacement for existing built in solutions".

**Context.** A function that does what one `Array` method or one expression already does adds code, tests, JSDoc and a rule for its bad input, and gives the caller nothing.

**Decision.** A function belongs in the package when it does more than one built-in does. A function that would only wrap one built-in is not part of it.

**Options.**

- **Only functions that add something** — chosen. The package stays a set of useful helpers, not a second copy of the language.
- **Wrappers for convenience** — rejected by the Owner.

**Consequences.**

- A new function says in its JSDoc what the built-ins cannot do.

<h3 id="d-003">⚖️ array/D-003 · One entry point, plain named functions, options on each call</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "Remove them"

**Source.** The Owner chose to have no configuration factories ("Remove them").

**Context.** A factory that binds defaults into every function needs a second entry for each function, a way to read the caller's arguments, and extra subpaths to keep its weight out of the main bundle.

**Decision.** Every function is a plain named export of `@sgx4u/array` and takes its options on each call. A caller who wants a default writes a small wrapper.

**Options.**

- **Plain named functions** — chosen. One way to call every function, and tree-shaking keeps the bundle small.
- **Factories that bind defaults** — rejected: a second way to call every function, for a convenience a wrapper gives.

**Consequences.**

- The package has one entry point.

<h3 id="d-004">⚖️ array/D-004 · A behaviour stays only when an ordinary caller relies on it</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-18, accepted by the Owner: "Keep only what the bar needs"

**Source.** The Owner chose "Keep only what the bar needs".

**Context.** Handling every imaginable input grows and slows the code for callers that do not exist.

**Decision.** A behaviour stays in the package only when an ordinary caller relies on it. Exotic input, such as sparse-array holes, `-0` or objects from another realm, gets no special handling.

**Options.**

- **Keep only what the bar needs** — chosen. Short code that does what ordinary callers expect.
- **Handle every input** — rejected: code grows and slows for callers that do not exist.

**Consequences.**

- A finding about exotic input is not a defect; the bar of [verification D-003](../verification/README.md#d-003) decides.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

No tasks yet.

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/array`](../../../project/array/README.md) that describe this module
