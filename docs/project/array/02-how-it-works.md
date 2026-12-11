<div align="center">
<h1 align="center">⚙️ How @sgx4u/array Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- Every function that returns an array returns a new one; holes read as `undefined`.
- A function takes one value directly, or one flat object when it needs several; every function that needs nothing but `array` also accepts the bare array, the async helpers, `removeItems` and `binItems` reject it with a `TypeError` because each needs another field, and any other array function whose type requires another field returns `undefined` for it ([array/D-006](../../brain/modules/array/README.md#d-006)). The same holds for a function that needs nothing but `arrays`, such as `zip` or `getUnion`: it also accepts the bare list of arrays ([array/D-011](../../brain/modules/array/README.md#d-011)).
- A function checks its options before its array, so a bad option throws even when the array is missing ([array/D-009](../../brain/modules/array/README.md#d-009)).
- A value that is not an array where one is required returns `undefined`; `is*` and `has*` return `false` for bad input and do not throw for it, though an error from your own callback or getter still propagates; the README's throw list names every function that does throw.
- Equality is SameValueZero unless the caller passes `equals`, which always gets the item from the earlier input as `left` ([array/D-001](../../brain/modules/array/README.md#d-001)); `by` is one property key or a function, and dotted paths are not paths.
- The sorted-search functions take the same `direction`, `nulls` and `sensitivity` as `sortBy`, so an array sorted by one key can be searched with the same options ([array/D-002](../../brain/modules/array/README.md#d-002), narrowed by [array/D-014](../../brain/modules/array/README.md#d-014)).
- The statistics use fast floating-point arithmetic over items; `getVariance` defaults to the sample variance, as `@sgx4u/number` does, and that package has the correctly rounded versions ([array/D-003](../../brain/modules/array/README.md#d-003)). A sum, product, running total or variance past `Number.MAX_VALUE` becomes `Infinity`, while the mean, median, percentile and standard deviation stay finite unless the true result is itself too large ([array/D-020](../../brain/modules/array/README.md#d-020)). Without `by`, `getMin`, `getMax` and `getExtent` throw `TypeError` for an item `<` cannot order, such as `NaN` ([array/D-015](../../brain/modules/array/README.md#d-015)).
- A key that cannot become a string or primitive, such as `Object.create(null)`, throws the engine's own `TypeError` when grouping, joining, sorting or searching ([array/D-016](../../brain/modules/array/README.md#d-016)).
- The async predicates count a truthy result, as the sync ones do ([array/D-004](../../brain/modules/array/README.md#d-004)).
- Functions that build a result from a count (combinations, permutations, subsets, pairs, tuples, `createRange`, `createTimes`, `repeatItem`, `repeatArray`, `cycleItems` and the pad functions) throw `RangeError` before building more than 1,000,000 results, or more than 10,000,000 items across a result of arrays ([array/D-005](../../brain/modules/array/README.md#d-005)). `createWindows` and `getWindowAggregates` have the same 10,000,000-item limit, because overlapping windows can hold far more items than the array ([array/D-013](../../brain/modules/array/README.md#d-013)). The error names the argument that drives the size, `step`, `start` or `end` for `createRange`, and gives the total the call would build ([array/D-018](../../brain/modules/array/README.md#d-018)).
- Index arguments follow the native methods: an infinite `fromIndex` is clamped as `Array#indexOf` and `Array#lastIndexOf` clamp it ([array/D-019](../../brain/modules/array/README.md#d-019)). `paginate` and `getPageItems` throw `RangeError` when the page offset is not a safe integer ([array/D-017](../../brain/modules/array/README.md#d-017)).
- `createArray(config)` binds defaults into every root function; the root entry, `./async` and `./combinatorics` keep async iteration and combinatorics out of the bundle of a caller who does not use them.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                       | What is there                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `@sgx4u/array`               | the synchronous helpers: guards, grouping, sets, sorting, diff, windows, ranges and the `createArray` factory |
| `@sgx4u/array/async`         | `mapAsync`, `filterAsync`, `reduceAsync` and the other async iteration helpers                                |
| `@sgx4u/array/combinatorics` | combinations, permutations, power set, pairs and Cartesian product                                            |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/array/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
