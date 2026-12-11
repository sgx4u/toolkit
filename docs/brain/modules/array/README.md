---
id: array
type: module
code: [packages/array/]
graph: [dir:packages/array]
updated: 2026-12-11
---

<div align="center">
<h1 align="center">🧺 Array 🧺</h1>

<h3 align="center">Immutable array helpers for everyday data work.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/array`](../../../project/array/README.md).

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

Callers copy, group, sort, diff and sample arrays without ever mutating the input.

1. Every function that returns an array returns a new one; holes read as `undefined`.
2. A function takes one value directly, or one flat object when it needs several; some also accept the bare array when the other fields have defaults.
3. A value that is not an array where one is required returns `undefined`; `is*` and `has*` return `false` and never throw; the README's throw list names every function that does throw.
4. Equality is SameValueZero unless the caller passes `equals`; `by` is one property key or a function, and dotted paths are not paths.
5. `createArray(config)` binds defaults into every root function; the root entry, `./async` and `./combinatorics` keep async iteration and combinatorics out of the bundle of a caller who does not use them.

**Out of scope:** Deep paths such as `"address.city"`: they are one property name.
**Done when:** [T-001](./T-001-verify-array.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/array`](../../../project/array/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/array/package.json      name @sgx4u/array, exports, scripts
packages/array/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/array/FUNCTIONS.md      one row per export, with a link to its guide
packages/array/README.md         what it is, install, usage and the full list of exports
packages/array/vitest.config.ts  tests and the coverage threshold
packages/array/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/array` — the synchronous helpers: guards, grouping, sets, sorting, diff, windows, ranges and the `createArray` factory.
- `@sgx4u/array/async` — `mapAsync`, `filterAsync`, `reduceAsync` and the other async iteration helpers.
- `@sgx4u/array/combinatorics` — combinations, permutations, power set, pairs and Cartesian product.

Areas of the code, as they appear in the README: Guards and checks, Grouping, counting and windows, Sets, intersections and differences, Sorting and searching, Diffs and patches between arrays, Async iteration, Combinatorics.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions that govern this package live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. The twenty below are this package's own. Each comes from the Owner's answers in the array review chats: D-001 to D-014 on 2026-12-11, and D-015 to D-020 on 2026-12-12. For four of the first eight the Owner let the reviewing agent choose the option, and for the other four the Owner picked the recommended option. For D-009 to D-020 the Owner took every recommended option. D-011 extends D-006, D-013 amends D-005, D-014 narrows D-002 and D-018 amends D-005's messages. Retracting any of them is the Owner's call.

<h3 id="d-001">⚖️ array/D-001 · `equals` always gets the earlier input's item as `left`</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The Owner wrote, of the finding that helpers pass the two items to `equals` in different orders: "this should not happen, we should align the behavior throughout the package."

**Context.** Most functions passed the item from the earlier input as `left`, but seven passed it the other way round: `getDifference`, `getIntersection`, `isDisjoint`, `isSubset`, `withoutValues`, `isPermutationOf` and `diffArrays`. An `equals` that is not symmetric gave answers that depended on the helper.

**Decision.** `left` is always the item from the earlier input: `array` or `first` before `item`, `value`, `values`, `of`, `other`, `others` or `second`, an earlier array in `arrays` before a later one, and within one array the item at the lower index.

**Options.**

- **One rule for every function** — chosen.
- **Leave the order unspecified** — rejected by the Owner.

**Consequences.**

- The seven functions were changed, and a contract test runs all 26 functions that take `equals` and checks the order of every call.
- `EqualsType` and the README state the rule.

<h3 id="d-002">⚖️ array/D-002 · Sorted search takes the ordering options that sorting takes</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The Owner wrote, of the finding that sorted search assumes nulls last and ignores the bound `sensitivity`: "Choose the option that you think is best." The reviewing agent chose the option below.

**Context.** `binarySearch`, `getSortedInsertIndex`, `getSortedLastInsertIndex`, `insertSorted` and `mergeSorted` assumed an ascending array with nullish keys last and the default sensitivity. A `createArray` instance with `nulls` or `sensitivity` sorted one way and searched another.

**Decision.** The five functions take `direction`, `nulls` and `sensitivity`, with the same defaults and errors as `sortBy`, and `createArray` binds `nulls` and `sensitivity` into them as it does for the sorts.

**Options.**

- **The same options as sorting** — chosen. Any array `sortBy` returns can be searched.
- **Keep the fixed assumption and document it** — rejected: the bound toolkit would still disagree with itself.

**Consequences.**

- The five functions share one `sortDefaultsFrom` with the sorts.

<h3 id="d-003">⚖️ array/D-003 · Statistics keep their own arithmetic and share `@sgx4u/number`'s defaults</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The Owner wrote, of the overlap between this package's statistics and `@sgx4u/number`, whose `getVariance` default differs: "Choose the option that you think is best." The reviewing agent chose the option below.

**Context.** Both packages export `getVariance` and `getStandardDeviation`. `@sgx4u/number` divided by `n - 1` by default and this package by `n`. `@sgx4u/number` rounds once from an exact sum, which was measured about ten times slower on a million values, and its functions take bare numbers where this package takes items with `by`.

**Decision.** This package does not depend on `@sgx4u/number` for its statistics. It keeps fast floating-point arithmetic over items, and a name both packages export gives the same answer by default: `getVariance` and `getStandardDeviation` default to the sample variance. The README points to `@sgx4u/number` for correctly rounded results.

**Options.**

- **Own arithmetic, shared defaults** — chosen.
- **Compute through `@sgx4u/number`** — rejected for the slowdown, about ten times on large arrays.
- **Keep the defaults apart** — rejected: one name should give one answer across the toolkit.

**Consequences.**

- `sample` now defaults to `true` here; `sample: false` gives the population variance.
- The mean stays finite when the running sum overflows, the one accuracy gap the comparison found.

<h3 id="d-004">⚖️ array/D-004 · Async predicates count a truthy result, as the sync ones do</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The Owner wrote, of the finding that the async predicates count only a result that is exactly `true`: "I do not have much knowledge in this, so choose the best option that fits the package." The reviewing agent chose the option below.

**Context.** `filterAsync`, `findAsync`, `someAsync` and `everyAsync` counted only `=== true`, while every synchronous predicate in this package, and every `Array` method, counts a truthy result. A JavaScript predicate that returned `1` or an object matched in `partition` and not in `filterAsync`.

**Decision.** The async predicates count a truthy result.

**Options.**

- **Truthy, as the sync helpers and `Array` methods** — chosen.
- **Exactly `true`** — rejected: the same predicate gave different answers in the sync and async helpers.
- **Throw on a non-boolean result** — rejected: stricter than every other predicate in the package, and the types already ask for a boolean.

**Consequences.**

- A predicate result such as `1` or `"yes"` now counts as a match in the four functions.

<h3 id="d-005">⚖️ array/D-005 · Functions that build a result from a count stop at 1,000,000 results</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The Owner wrote, of the finding that the combinatorics functions have no size cap: "I do not have much knowledge in this, so choose the best option that fits the package." The reviewing agent chose the option below.

**Context.** `getCombinations`, `getPermutations`, `getPowerSet`, `getPairs` and `getCartesianProduct` build their whole result in memory. A power set of 40 items, or the permutations of 15, would stall the process or run out of memory before returning, and the count is known before any work starts. The same held for the functions that build items from a caller's number: `repeatItem`, `repeatArray`, `cycleItems` and `createTimes` with a `count` of 1e9 ran for seconds before the engine threw, and `padArrayEnd` with a `length` of 1e9 ended the Node process with an out-of-memory crash no caller could catch. `createRange` already stopped at 1,000,000 values.

**Decision.** These functions compute how many items or arrays they would create, before creating any, and throw `RangeError` when it is more than 1,000,000, the same limit as `createRange`. For `padArrayStart` and `padArrayEnd` only the added pad items count, so padding a long array still works. `binItems` limits its bin count, and `sampleWeighted` limits `count` when `replacement` is true. `toArray` keeps its contract of returning `undefined`: an array-like object that is not iterable, such as `{ length: 1e9 }`, returns `undefined` above 1,000,000, because its length is only a number. The Owner chose this extension in the final review pass, after the class search found these three. A result of arrays is also limited to 10,000,000 items across all its arrays, because a million combinations of a million items each pass the first limit and still exhaust memory. The limits are shared constants.

**Options.**

- **One shared limit, checked before building** — chosen.
- **No limit** — rejected: a mistaken or untrusted length hangs the caller instead of failing fast.
- **Lazy generators instead of arrays** — rejected for now: a new API shape, and a caller who collects the generator meets the same problem.
- **A caller-set limit** — rejected until a caller needs more than 1,000,000 results.

**Consequences.**

- A result of exactly 1,000,000 values or arrays is still built; one more throws. Of the combinatorics functions, only `getCombinations` and `getCartesianProduct` can reach the item limit before the result limit.
- `getWindowAggregates`, `sampleWeighted` without replacement, and `toArray` given an array, a typed array, a string or another iterable are not capped: their output grows with an input the caller already holds.

<h3 id="d-006">⚖️ array/D-006 · Every function that needs only `array` accepts a bare array</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** In the final review pass the Owner chose "Yes, all of them (Recommended)" for the question of whether the functions that need only `array` should accept a bare array.

**Context.** The README promised only that "some functions" accept a bare array. Most functions that need only `array` did, but ten did not: `findDuplicateIndexes`, `findDuplicateItems`, `flattenTree`, `getPermutations`, `getUniqueSorted`, `isSorted`, `isUnique`, `joinItems`, `sliceArray` and `sortNatural`. For `isUnique` and `isSorted` the gap gave a silently wrong answer: `isUnique([1, 2])` returned `false`.

**Decision.** Every function whose only required field is `array` reads a bare array as `{ array }`, bound versions on `createArray` included. The async helpers always need a worker, so they keep rejecting a bare array, with a `TypeError` that names the arguments object instead of reporting `array` as `undefined`.

**Options.**

- **A rule for every such function** — chosen.
- **Only `isUnique` and `isSorted`** — rejected: it fixes the wrong answer but keeps the guesswork for the rest.
- **No change** — rejected: the convention stays a list to memorize.

**Consequences.**

- The README states the rule. A new function that needs only `array` must accept a bare array.

**Amended 2026-12-11.** The next review found two functions whose only formally required field is `array` but which always need one more: `binItems` (`binCount` or `binWidth`) and `removeItems` (`predicate` or `values`). Both returned `undefined` for a bare array. The Owner chose "Reject with a TypeError (Recommended)", so the rule now covers functions whose other fields all have defaults. `binItems` and `removeItems` reject a bare array with the same `TypeError` as the async helpers. A function whose type requires another field, such as `chunk` or `sortBy`, still returns `undefined` for a bare array, as for any argument that is not an arguments object. That check pushed `binItems` past its 1.5 kB size budget, and the Owner chose "Raise binItems budget to 1.6 kB (Recommended)" over keeping `binItems` as an exception. On 2026-12-12, with `binItems` measuring 1.59 kB after the second review pass, the Owner raised the budget to 1.7 kB: "Raise the binItems budget too."

<h3 id="d-007">⚖️ array/D-007 · `applyArrayPatch` takes the `equals` its patch was built with</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** In the review of 2026-12-11 the Owner chose "Add equals to applyArrayPatch (Recommended)".

**Context.** `diffArraySequence` takes an `equals` and its guide says to apply the patch with `applyArrayPatch`, which matched only by SameValueZero. A diff of objects compared by id returned `undefined` when applied, even through `createArray`.

**Decision.** `applyArrayPatch` takes an optional `equals`, called with the source item as `left` (D-001), and `createArray` binds the config `equals` into it. `keep` still copies the source items. A `remove` run first checks that the source item is the run item itself (`Object.is`), because a diff stores the removed source items there, and then `equals`, so an `equals` that compares two different shapes still applies its own diff.

**Options.**

- **Add `equals`** — chosen.
- **Document the limit** — rejected: the documented diff-then-apply round trip would still fail for objects.

**Consequences.**

- A patch and its application use the same equality. Removing the field later is a breaking change.

<h3 id="d-008">⚖️ array/D-008 · `reduceAsync` accepts an explicit `undefined` start</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** In the review of 2026-12-11 the Owner chose "Accept explicit undefined (Recommended)".

**Context.** `reduceAsync` rejected `initialValue: undefined` as missing, though its type allows an accumulator type that includes `undefined`.

**Decision.** Only a missing `initialValue` field rejects; a present `undefined`, own or inherited, is the starting accumulator, as with `Array#reduce`.

**Options.**

- **Check presence** — chosen.
- **Document "missing or `undefined`"** — rejected: it keeps a valid accumulator type unusable.

**Consequences.**

- Callers that relied on the rejection for `undefined` now get a result instead.

<h3 id="d-009">⚖️ array/D-009 · Options are checked before the array</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The reviewing agent recommended one rule, options first, and the Owner answered: "go with your recommendations on all of them."

**Context.** About 25 functions read the array before their options: the pagination, sampling, numeric-reducer, diff and LCS functions, `getMin`, `getMax`, `getExtent` and `isUnique`. A bad option next to a bad array then returned `undefined` without a word, while their siblings threw, and 15 guides already promised "throws before the array is checked".

**Decision.** Every function reads its arguments object, then validates every option it validates, then reads the array, and only then returns early for an empty array. A bad option throws, or makes an `is*` function return `false`, whatever the array is.

**Options.**

- **Options first** — chosen. It matches most of the package and the guides.
- **Array first** — rejected: a mistaken option is hidden whenever the array is missing.

**Consequences.**

- `getOffsetItems({ array: null, offset: -1, limit: 1 })` now throws `RangeError`, and `isUnique({ array: [], equals: 5 })` now returns `false`.
- A new function follows the same order.

<h3 id="d-010">⚖️ array/D-010 · `zipWith` and `unzipWith` pass `combine` one array</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The reviewing agent recommended the API change over a documented limit, and the Owner answered: "go with your recommendations on all of them."

**Context.** `zipWith` called `combine(...row)` and `unzipWith` called `combine(...column)`. Spreading data whose size the caller controls into arguments overflowed the stack above about 120,000 rows, with the engine's own `RangeError`.

**Decision.** `combine` takes `(items, index)`: the row tuple for `zipWith`, the column for `unzipWith`, as one array.

**Options.**

- **One array** — chosen. No size limit, and the package is unpublished.
- **Keep the spread and document a limit of about 100,000** — rejected: valid input would still crash.

**Consequences.**

- A `combine` written for the spread form must take the array instead, for example `(items) => items[0] + items[1]`.

<h3 id="d-011">⚖️ array/D-011 · A function that needs only `arrays` accepts the bare list</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The reviewing agent recommended extending [D-006](#d-006) to `arrays`, and the Owner answered: "go with your recommendations on all of them."

**Context.** D-006 covers functions whose only required field is `array`. Seven functions need nothing but `arrays`: `concatArrays`, `interleave`, `zip`, `getUnion`, `getIntersection`, `getSymmetricDifference` and `getCartesianProduct`. Each returned `undefined` for a bare list, the silent wrong answer D-006 removed for `array`.

**Decision.** This extends D-006: a function whose only required field is `arrays`, because all its other fields have defaults, reads a bare array as `{ arrays }`, bound versions on `createArray` and `createCombinatorics` included.

**Options.**

- **Extend the rule** — chosen.
- **Keep it to `array`** — rejected: the same guesswork for a second field name.

**Consequences.**

- `zip([[1, 2], [3, 4]])` now returns `[[1, 3], [2, 4]]` instead of `undefined`.

<h3 id="d-012">⚖️ array/D-012 · `zipToObject`, `transpose` and `concatArrays`'s `skipEmpty` are removed</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The Owner answered "go with your recommendations on all of them", and of the overlap with `@sgx4u/object`: "If this function makes sense in both these packages then we can keep both, otherwise if not needed in one then remove there."

**Context.** `zipToObject` built an object from keys and values, which is the job of `@sgx4u/object`'s `zipObject`, and the two disagreed on bad keys, symbols and dangerous keys. `transpose` and `unzip` were the same function. `skipEmpty` could not change `concatArrays`' result, because an empty array adds no items.

**Decision.** All three are removed. Build an object with `zipObject` from `@sgx4u/object`; turn rows into columns with `unzip`, which pairs with `zip` and `unzipWith`.

**Options.**

- **Remove** — chosen. The package is unpublished, so nothing needs a migration path.
- **Keep them and document the overlap** — rejected: two answers to one question.

**Consequences.**

- A value function for `zipObject` becomes `keys.map(fn)` at the call site.

<h3 id="d-013">⚖️ array/D-013 · `getWindowAggregates` stops at 10,000,000 items</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The reviewing agent recommended the shared item limit, and the Owner answered: "go with your recommendations on all of them."

**Context.** [D-005](#d-005) left `getWindowAggregates` uncapped because its output grows with an input the caller already holds. Overlapping windows do not: with `partial` true, the default, the windows hold about n × min(size, n) items, so 100,000 items run out of memory.

**Decision.** This amends D-005: `getWindowAggregates` computes how many items its windows would hold, before building any, and throws `RangeError` above the shared 10,000,000-item limit.

**Options.**

- **The shared item limit** — chosen.
- **No limit** — rejected: a large valid array crashes the process.

**Consequences.**

- Windows over a large array with a large `size` need `partial: false` or a smaller array.
- `createWindows` builds the same windows, so the second review pass gave it the same limit.

<h3 id="d-014">⚖️ array/D-014 · Sorted search matches single-key sorts</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-11, by the Owner in the array review chat

**Source.** The reviewing agent recommended narrowing the wording of [D-002](#d-002), and the Owner answered: "go with your recommendations on all of them."

**Context.** D-002 said any array `sortBy` returns can be searched. The search functions take one `by` and call-level options, so an array sorted by several keys, or by a key object with its own direction or locale, cannot be described to them.

**Decision.** This narrows D-002: an array that `sortBy` sorted by one key, with the same call-level options, can be searched. `sortNatural`'s output is searched with `numeric: true`.

**Options.**

- **Narrow the wording** — chosen. The behaviour is unchanged, and a fixed-seed property test now checks it.
- **Accept `keys` in the five search functions** — rejected for now: a larger API than any caller has asked for.

**Consequences.**

- The search guides and the manual say "sorted by one key".

<h3 id="d-015">⚖️ array/D-015 · `getMin`, `getMax` and `getExtent` reject unordered items</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the array review chat

**Source.** The reviewing agent recommended the option chosen below, and the Owner answered: "go with your recommendations on all of them."

**Context.** Without `by`, the three functions compare items with `<`. `NaN`, an invalid `Date` and `undefined` compare false both ways, so the answer depended on where they sat: `getMin([NaN, 1])` returned `NaN` and `getMin([1, NaN])` returned `1`.

**Decision.** Without `by`, every item must satisfy `item <= item`. An item that does not, such as `NaN`, an invalid `Date` or `undefined`, throws `TypeError` naming `items`.

**Options.**

- **Throw `TypeError`** — chosen. One answer for every order, and the same error family as the numeric reducers.
- **Skip unordered items** — rejected: silently drops data the caller may not know is there.
- **Leave it** — rejected: a result that depends on item order.

**Consequences.**

- With `by`, the existing sort rules still apply, so nullish keys, `NaN` and invalid dates go last.

<h3 id="d-016">⚖️ array/D-016 · Keys that cannot become a string or primitive throw the engine's error</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the array review chat

**Source.** The reviewing agent recommended the option chosen below, and the Owner answered: "go with your recommendations on all of them."

**Context.** Grouping, joining, sorting and sorted search turn keys into strings or primitives. A key such as `Object.create(null)` makes the engine throw its own `TypeError`, and the guides did not say so.

**Decision.** The behaviour stays, and the README and the fourteen affected guides document it: such a key throws the engine's own `TypeError` from the conversion.

**Options.**

- **Document the engine error** — chosen. No extra check on the hot path.
- **Wrap it in a package error** — rejected: a check on every key for a case the engine already reports.

**Consequences.**

- Tests in `countBy` and `sortBy` pin the error.

<h3 id="d-017">⚖️ array/D-017 · `paginate` and `getPageItems` throw when the page offset is not a safe integer</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the array review chat

**Source.** The reviewing agent recommended the option chosen below, and the Owner answered: "go with your recommendations on all of them."

**Context.** `(page - 1) * pageSize` can pass `Number.MAX_SAFE_INTEGER` for valid `page` and `pageSize` values, and then the offset is rounded and the page silently holds the wrong items.

**Decision.** Both functions throw `RangeError` naming `page` when the offset is not a safe integer. The check runs after `pageSize` and before the array, as [D-009](#d-009) orders.

**Options.**

- **Throw `RangeError`** — chosen.
- **Clamp to the last page** — rejected: hides a caller bug.

**Consequences.**

- An offset of exactly `Number.MAX_SAFE_INTEGER` is still accepted, and tests pin both sides of that edge.

<h3 id="d-018">⚖️ array/D-018 · Size-limit errors name the argument that drives the size</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the array review chat

**Source.** The reviewing agent recommended the option chosen below, and the Owner answered: "go with your recommendations on all of them." Of the size budget the first version left open, the Owner wrote: "raise the combinatorics budget so the message shows the total", and of the remaining suggestions: "follow what you think will be best for the package."

**Context.** The [D-005](#d-005) limits reported `array` even when `step` or `end` made the result large, and did not say how large it would be.

**Decision.** `createRange` names `step` when it is not `1` or `-1`, and otherwise the bound farther from zero, `start` or `end`. `getPermutations` and `getWindowAggregates`, which named `size`, now name `array`, as does the new `createWindows` limit; the other limits already named the argument their count comes from, such as `count`, `size`, `length` or `arrays`. Every limit message also gives the computed total, such as `, not 3628800` for ten permutations. This amends D-005's messages, not its limits.

**Options.**

- **Name the driving argument and give totals** — chosen. The totals cost the `combinatorics` entry 13 B, past its 2,000 B budget, and the Owner raised the budget to 2,050 B.
- **Leave the messages** — rejected: the error pointed at the wrong argument.

**Consequences.**

- The `combinatorics` size budget is 2,050 B.
- `assertResultCount` calls `assertItemCount` for its item check instead of repeating it.

<h3 id="d-019">⚖️ array/D-019 · `getIndexOf` and `getLastIndexOf` clamp an infinite `fromIndex`</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the array review chat

**Source.** The reviewing agent recommended the option chosen below, and the Owner answered: "go with your recommendations on all of them."

**Context.** `Array#indexOf` treats `fromIndex: -Infinity` as `0`, and `Array#lastIndexOf` treats `Infinity` as the last index. Both helpers returned `undefined` for any non-integer, so these two "search everything" values found nothing.

**Decision.** An infinite `fromIndex` follows the same clamping as an out-of-range integer, as in the native methods. `NaN` and fractions still return `undefined`.

**Options.**

- **Match the native methods** — chosen.
- **Return `undefined`** — rejected: surprising for the value people pass to mean "from the end".

**Consequences.**

- Tests compare both helpers with the native methods.

<h3 id="d-020">⚖️ array/D-020 · Numeric aggregates document overflow to `Infinity`</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> accepted 2026-12-12, by the Owner in the array review chat

**Source.** The reviewing agent recommended the option chosen below, and the Owner answered: "go with your recommendations on all of them."

**Context.** `getSum`, `getProduct`, `getRunningTotals`, `getVariance` and the `"sum"` window aggregate use plain floating point, so a result or a partial result past `Number.MAX_VALUE` becomes `Infinity` without an error. The guides said only that they return the sum or product.

**Decision.** The behaviour stays and is documented, with an example in each guide. The README names the reducers that stay finite unless the true result is itself past `Number.MAX_VALUE`: `getMean`, `getMedian`, `getPercentile` and `getStandardDeviation`.

**Options.**

- **Document it** — chosen. The same result as plain JavaScript, at no cost.
- **Throw on overflow** — rejected: a check on every step, and an `Infinity` result is already visible.

**Consequences.**

- Tests pin both the overflowing and the finite functions.
- The independent review found two wrong answers near the limit, now fixed: `getProduct` returned `NaN` for an overflow followed by `0` and now returns the signed zero, and `getMean` of three `Number.MAX_VALUE` items returned `Infinity`, which made `getVariance` `NaN`, and now stays between the items.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-array.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10, updated by the review of 2026-12-11 (branch `review/array`):

- ~~coverage threshold is lines 90, branches 84~~: the threshold is now 100 on lines, branches, functions and statements, and coverage meets it
- the rest of the checklist (`pnpm verify:package`, the options contract test, the large fuzz run, the browser smoke) still waits on [verification/T-001](../verification/T-001-verify-package-command.md) and [T-003](../verification/T-003-behaviour-checks.md)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (10 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                                  |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 2026-11-28 | [#35](https://github.com/sgx4u/toolkit/pull/35)   | feat(array): add the immutable @sgx4u/array library                                                    |
| 2026-11-28 | [#41](https://github.com/sgx4u/toolkit/pull/41)   | Make drop and dropLast return the input unchanged for a count of 0                                     |
| 2026-11-30 | [#48](https://github.com/sgx4u/toolkit/pull/48)   | refactor(array): bring @sgx4u/array up to package standards                                            |
| 2026-11-30 | [#61](https://github.com/sgx4u/toolkit/pull/61)   | refactor(array): improve @sgx4u/array code quality                                                     |
| 2026-11-30 | [#75](https://github.com/sgx4u/toolkit/pull/75)   | Correct the async helpers’ rejection and visitation docs                                               |
| 2026-11-30 | [#82](https://github.com/sgx4u/toolkit/pull/82)   | Add property tests for array helper identities                                                         |
| 2026-11-30 | [#103](https://github.com/sgx4u/toolkit/pull/103) | fix(array,retry): throw errors in one expected-received shape                                          |
| 2026-12-03 | [#136](https://github.com/sgx4u/toolkit/pull/136) | Skip the shared prefix before the LCS table in @sgx4u/array, and name every thrown error in its guides |
| 2026-12-03 | [#137](https://github.com/sgx4u/toolkit/pull/137) | Order @sgx4u/array declarations caller first, then callees (move-only)                                 |
| 2026-12-03 | [#178](https://github.com/sgx4u/toolkit/pull/178) | refactor(array): define keyed helpers and sequence helpers after their callers                         |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                     | Task                | Depends on         | Status  |
| -------------------------------------- | ------------------- | ------------------ | ------- |
| [array/T-001](./T-001-verify-array.md) | Verify @sgx4u/array | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
