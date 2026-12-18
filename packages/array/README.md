<div align="center">
<h1 align="center">🧺 @sgx4u/array 🧺</h1>

<h3 align="center">Immutable array helpers for grouping, sorting, sets, diffing, sampling and async work, with types that say what a call takes and returns.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/develop/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/array` is 112 small functions for the array work that `Array` methods leave to you: grouping, chunking, sorting by several keys, set operations, diffs and patches, statistics, sampling and running async callbacks with a limit. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/array       # pnpm
npm install @sgx4u/array    # npm
yarn add @sgx4u/array       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { chunk, getUnion, groupBy, mapAsync, sortBy } from "@sgx4u/array";

chunk({ array: [1, 2, 3, 4, 5], size: 2 });
// [[1, 2], [3, 4], [5]]

getUnion([
    [1, 2],
    [2, 3],
]);
// [1, 2, 3]

const users = [
    { name: "Cy", age: 30, team: "a" },
    { name: "Ann", age: 25, team: "b" },
    { name: "Bo", age: 30, team: "a" },
];

sortBy({ array: users, keys: ["age", "name"] }).map((user) => user.name);
// ["Ann", "Bo", "Cy"]

groupBy({ array: users, by: "team" });
// { a: [Cy, Bo], b: [Ann] }, each as the full user object

await mapAsync({
    array: [3, 1, 2],
    mapper: async (item) => item * 2,
    concurrency: 2,
});
// [6, 2, 4], in input order
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated.** No function changes an input, and every array result is a new array.
- **The types are the contract.** A function takes what its types say and returns the plain result. A function that does arithmetic, such as `getSum` or `getMean`, takes an array of numbers, or any array with a `by` that reads a number. `undefined` is in a return type only where an in-type input has no answer: the mean of an empty array, or `applyArrayPatch` with a patch that does not fit.
- **A value the function cannot use throws.** An in-type value such as a size of `0` or a fractional count throws `RangeError` with the message `<functionName>: <argument> must be <requirement>, received <value>`, for example `chunk: size must be a positive integer, received 0`, unless the JSDoc documents a natural result for it.
- **One size limit.** A call may create at most 1,000,000 items (or result arrays) from a count you pass, such as in `createRange`, `repeatArray`, `getCombinations` or `getPowerSet`. One more throws `RangeError` (`<functionName>: the call would create more than 1000000 items`) before anything is built. For `padArrayStart` and `padArrayEnd` the count is the items added. `createWindows` and `getWindowAggregates` have no limit.
- **Argument shape.** A function that needs only an array takes the bare array, such as `getMean([1, 2, 3])`. A function that needs more takes one flat object, such as `chunk({ array, size })`. A function whose other fields are all optional takes both forms. `createRange` also takes a bare number: `createRange(3)` is `[0, 1, 2]`.
- **Equality.** Items are equal by SameValueZero (`===` for ordinary values) unless you pass `equals`. `equals({ left, right })` gets the item from the earlier input as `left`.
- **`by`** is one property key or a function `(item, index, array) => value`. A dotted string such as `"address.city"` is one property name, not a path.
- **Async.** The async functions keep results in input order, run at most `concurrency` callbacks at once (default: all), and respect `stopOnError` and an `AbortSignal`. `someAsync`, `everyAsync` and `findAsync` resolve as soon as the answer is known. `reduceAsync` has no `concurrency`: it runs one step at a time.
- **Random.** `shuffleItems` and the sample functions take `random` or a `seed`. The same seed gives the same result in every version of the package.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](./FUNCTIONS.md) lists all 112 in one table; `pnpm functions` writes it and these lines.

<h3 id="check-and-convert">Check and convert</h3>

Test a value, or turn it into an array.

- [`ensureArray`](./src/ensure-array/ensure-array.ts) — Returns `value` as a new array.
- [`isArrayLike`](./src/is-array-like/is-array-like.ts) — Reports whether `value` is a string or an object with a safe non-negative integer `length`.
- [`isNonEmptyArray`](./src/is-non-empty-array/is-non-empty-array.ts) — Reports whether `value` is an array with at least one item.
- [`isTypedArray`](./src/is-typed-array/is-typed-array.ts) — Reports whether `value` is a typed array.
- [`compact`](./src/compact/compact.ts) — Returns a new array without the falsy items.
- [`compactNullish`](./src/compact-nullish/compact-nullish.ts) — Returns a new array without `null` and `undefined`.

<h3 id="take-drop-and-split">Take, drop and split</h3>

Cut an array into the part you want.

- [`takeWhile`](./src/take-while/take-while.ts) — Returns the leading run of items that satisfy `predicate`.
- [`takeLastWhile`](./src/take-last-while/take-last-while.ts) — Returns the trailing run of items that satisfy `predicate`.
- [`dropWhile`](./src/drop-while/drop-while.ts) — Drops the leading run of items that satisfy `predicate` and returns the rest.
- [`dropLastWhile`](./src/drop-last-while/drop-last-while.ts) — Drops the trailing run of items that satisfy `predicate` and returns the rest.
- [`splitAt`](./src/split-at/split-at.ts) — Splits an array into the items before `index` and the items from `index` on.
- [`splitWhen`](./src/split-when/split-when.ts) — Splits an array at the first item that satisfies `predicate`.
- [`getItemsAt`](./src/get-items-at/get-items-at.ts) — Returns the items at `indexes`, in the order of `indexes`.
- [`getPageItems`](./src/get-page-items/get-page-items.ts) — Returns the items on one page and nothing else.
- [`paginate`](./src/paginate/paginate.ts) — Returns one page of items plus the metadata for a pager.

<h3 id="chunk-group-and-partition">Chunk, group and partition</h3>

Break an array into groups or windows.

- [`chunk`](./src/chunk/chunk.ts) — Splits an array into consecutive groups of `size` items.
- [`chunkBy`](./src/chunk-by/chunk-by.ts) — Splits an array into groups of consecutive items that share a key.
- [`groupBy`](./src/group-by/group-by.ts) — Groups items by a key.
- [`groupByKeys`](./src/group-by-keys/group-by-keys.ts) — Groups items once for each key, nesting one record per key.
- [`indexBy`](./src/index-by/index-by.ts) — Keeps one item for each key.
- [`countBy`](./src/count-by/count-by.ts) — Counts items by a key.
- [`partition`](./src/partition/partition.ts) — Splits an array into the items that satisfy `predicate` and the items that do not.
- [`partitionBy`](./src/partition-by/partition-by.ts) — Places each item in the array of the first predicate that accepts it.
- [`createWindows`](./src/create-windows/create-windows.ts) — Copies windows of `size` items that start at `0`, `step`, `2 * step`, and so on.
- [`getWindowAggregates`](./src/get-window-aggregates/get-window-aggregates.ts) — Computes a value for each sliding window of an array.

<h3 id="unique-count-and-sets">Unique, count and sets</h3>

Find duplicates, count items and compare arrays as sets.

- [`getUniqueItems`](./src/get-unique-items/get-unique-items.ts) — Drops duplicate items, keeping the first or last occurrence.
- [`getUniqueItemsBy`](./src/get-unique-items-by/get-unique-items-by.ts) — Drops items whose `by` result was already seen, keeping the first or last.
- [`getUniqueSorted`](./src/get-unique-sorted/get-unique-sorted.ts) — Drops items that match the item just before them in an already sorted array.
- [`findDuplicateItems`](./src/find-duplicate-items/find-duplicate-items.ts) — Returns the first occurrence of each value that appears more than once.
- [`findDuplicateIndexes`](./src/find-duplicate-indexes/find-duplicate-indexes.ts) — Returns every index of each value that appears more than once.
- [`findIndexes`](./src/find-indexes/find-indexes.ts) — Returns every index whose item satisfies `predicate`, in ascending order.
- [`countOccurrences`](./src/count-occurrences/count-occurrences.ts) — Counts the items equal to `value`.
- [`getFrequencies`](./src/get-frequencies/get-frequencies.ts) — Returns how often each distinct value appears, in first-seen order.
- [`getMode`](./src/get-mode/get-mode.ts) — Returns the most frequent items, in first-seen order.
- [`getUnion`](./src/get-union/get-union.ts) — Keeps the first-seen item from every array.
- [`getIntersection`](./src/get-intersection/get-intersection.ts) — Keeps the unique items of the first array that appear in every other array.
- [`getDifference`](./src/get-difference/get-difference.ts) — Keeps the unique items of `array` that appear in none of `others`.
- [`getSymmetricDifference`](./src/get-symmetric-difference/get-symmetric-difference.ts) — Keeps the items that occur in an odd number of the arrays.
- [`isDisjoint`](./src/is-disjoint/is-disjoint.ts) — Reports whether two arrays share no item.
- [`isSubset`](./src/is-subset/is-subset.ts) — Reports whether every item of `array` appears in `of`.
- [`isSuperset`](./src/is-superset/is-superset.ts) — Reports whether `array` contains every item of `of`.
- [`isUnique`](./src/is-unique/is-unique.ts) — Reports whether no two items are equal.
- [`isEqualArray`](./src/is-equal-array/is-equal-array.ts) — Reports whether two arrays have the same length and equal items in the same order.
- [`isPermutationOf`](./src/is-permutation-of/is-permutation-of.ts) — Reports whether two arrays hold the same items the same number of times.

<h3 id="sort-and-search">Sort and search</h3>

Sort by one or more keys, and search or merge sorted arrays.

- [`sortBy`](./src/sort-by/sort-by.ts) — Sorts a copy of `array` by one or more keys.
- [`sortNatural`](./src/sort-natural/sort-natural.ts) — Sorts a copy of `array` so that number-like parts of text compare as numbers: `"item2"` comes before `"item10"`.
- [`createComparator`](./src/create-comparator/create-comparator.ts) — Builds a comparator for `Array.prototype.sort` from the same keys and options `sortBy` takes.
- [`isSorted`](./src/is-sorted/is-sorted.ts) — Reports whether `array` is already in the order `sortBy` would give it.
- [`binarySearch`](./src/binary-search/binary-search.ts) — Returns the lowest index of an item whose key ties with the key of `value` in a sorted array, or `undefined` when there is none.
- [`getSortedInsertIndex`](./src/get-sorted-insert-index/get-sorted-insert-index.ts) — Returns the lowest index at which `value` can be inserted into a sorted array and keep it sorted.
- [`getSortedLastInsertIndex`](./src/get-sorted-last-insert-index/get-sorted-last-insert-index.ts) — Returns the highest index at which `value` can be inserted into a sorted array and keep it sorted.
- [`insertSorted`](./src/insert-sorted/insert-sorted.ts) — Returns a copy of a sorted array with `value` inserted in its place.
- [`mergeSorted`](./src/merge-sorted/merge-sorted.ts) — Merges two sorted arrays into one sorted array.

<h3 id="update-without-mutating">Update without mutating</h3>

Return a changed copy.

- [`updateAt`](./src/update-at/update-at.ts) — Replaces the item at an index.
- [`updateWhere`](./src/update-where/update-where.ts) — Updates the first matching item, or every match.
- [`replaceItem`](./src/replace-item/replace-item.ts) — Replaces the first item equal to `item`, or every equal item.
- [`toggleItem`](./src/toggle-item/toggle-item.ts) — Removes every item equal to `item`, or inserts `item` when none is equal.
- [`removeAtIndexes`](./src/remove-at-indexes/remove-at-indexes.ts) — Removes the items at the listed indexes.
- [`removeItems`](./src/remove-items/remove-items.ts) — Removes the items that match a predicate or equal one of `values`.
- [`moveItem`](./src/move-item/move-item.ts) — Moves the item at `from` so that it has the index `to` in the result.
- [`swapItems`](./src/swap-items/swap-items.ts) — Swaps the items at two indexes.
- [`rotateItems`](./src/rotate-items/rotate-items.ts) — Rotates the items of an array by `steps` and returns a new array.
- [`padArrayStart`](./src/pad-array-start/pad-array-start.ts) — Pads the start of an array with `value` up to `length` and returns a new array.
- [`padArrayEnd`](./src/pad-array-end/pad-array-end.ts) — Pads the end of an array with `value` up to `length` and returns a new array.
- [`repeatArray`](./src/repeat-array/repeat-array.ts) — Joins `times` copies of an array end to end and returns a new array.
- [`cycleItems`](./src/cycle-items/cycle-items.ts) — Takes `count` items from an array, starting over after the last one.
- [`intersperse`](./src/intersperse/intersperse.ts) — Places a separator between the items of an array and returns a new array.
- [`joinItems`](./src/join-items/join-items.ts) — Joins the formatted items into one string.

<h3 id="zip-interleave-and-flatten">Zip, interleave and flatten</h3>

Combine arrays, or reshape rows and trees.

- [`zip`](./src/zip/zip.ts) — Builds tuples from the items at the same index in each array.
- [`zipWith`](./src/zip-with/zip-with.ts) — Combines the items at the same index of each array with `combine`.
- [`unzip`](./src/unzip/unzip.ts) — Turns an array of rows into columns.
- [`unzipWith`](./src/unzip-with/unzip-with.ts) — Turns rows into columns and combines each column with `combine`.
- [`interleave`](./src/interleave/interleave.ts) — Reads arrays in round-robin order and returns a new array.
- [`flattenTree`](./src/flatten-tree/flatten-tree.ts) — Lists every node of a forest in depth-first pre-order.

<h3 id="numbers-and-statistics">Numbers and statistics</h3>

Aggregate numbers, bin them and build ranges.

- [`getSum`](./src/get-sum/get-sum.ts) — Adds up the numbers in an array.
- [`getProduct`](./src/get-product/get-product.ts) — Multiplies the numbers in an array.
- [`getMean`](./src/get-mean/get-mean.ts) — Returns the arithmetic mean of the numbers in an array.
- [`getMedian`](./src/get-median/get-median.ts) — Returns the median of the numbers in an array.
- [`getPercentile`](./src/get-percentile/get-percentile.ts) — Returns a percentile of the numbers in an array.
- [`getVariance`](./src/get-variance/get-variance.ts) — Returns the variance of the numbers in an array.
- [`getStandardDeviation`](./src/get-standard-deviation/get-standard-deviation.ts) — Returns the standard deviation of the numbers in an array.
- [`getRunningTotals`](./src/get-running-totals/get-running-totals.ts) — Returns the running total after each number in an array.
- [`getMin`](./src/get-min/get-min.ts) — Returns the first smallest item of an array.
- [`getMax`](./src/get-max/get-max.ts) — Returns the first largest item of an array.
- [`getExtent`](./src/get-extent/get-extent.ts) — Returns the first smallest and the first largest item of an array.
- [`binItems`](./src/bin-items/bin-items.ts) — Builds a histogram of the numbers in an array.
- [`createRange`](./src/create-range/create-range.ts) — Builds a range of numbers from `start` by `step`.

<h3 id="random">Random</h3>

Shuffle and sample, repeatably with a `seed`.

- [`shuffleItems`](./src/shuffle-items/shuffle-items.ts) — Returns a new array with the same items in a random order.
- [`sampleItem`](./src/sample-item/sample-item.ts) — Returns one item chosen uniformly from the array.
- [`sampleItems`](./src/sample-items/sample-items.ts) — Returns up to `count` distinct items in random order, without replacement.
- [`sampleWeighted`](./src/sample-weighted/sample-weighted.ts) — Draws items with probability proportional to their weight.

<h3 id="diff-and-patch">Diff and patch</h3>

Compare two arrays and apply the difference.

- [`diffArrays`](./src/diff-arrays/diff-arrays.ts) — Returns the items added to and removed from `first` to reach `second`.
- [`diffArraysByKey`](./src/diff-arrays-by-key/diff-arrays-by-key.ts) — Compares two arrays by key.
- [`diffArraySequence`](./src/diff-array-sequence/diff-array-sequence.ts) — Returns a patch that turns `first` into `second`.
- [`applyArrayPatch`](./src/apply-array-patch/apply-array-patch.ts) — Applies a patch to an array and returns the new array.
- [`getLongestCommonPrefix`](./src/get-longest-common-prefix/get-longest-common-prefix.ts) — Returns the leading items that two arrays share.
- [`getLongestCommonSuffix`](./src/get-longest-common-suffix/get-longest-common-suffix.ts) — Returns the trailing items that two arrays share.
- [`getLongestCommonSubsequence`](./src/get-longest-common-subsequence/get-longest-common-subsequence.ts) — Returns one longest common subsequence of two arrays.

<h3 id="combinatorics">Combinatorics</h3>

Build every combination, permutation or pair.

- [`getCombinations`](./src/get-combinations/get-combinations.ts) — Returns every combination of `size` items, in lexicographic index order.
- [`getPermutations`](./src/get-permutations/get-permutations.ts) — Returns every ordered arrangement of `size` items, in lexicographic index order.
- [`getPowerSet`](./src/get-power-set/get-power-set.ts) — Returns every subset, from the empty subset through the full array.
- [`getPairs`](./src/get-pairs/get-pairs.ts) — Returns every unordered pair of items, in lexicographic index order.
- [`getCartesianProduct`](./src/get-cartesian-product/get-cartesian-product.ts) — Returns every tuple that takes one item from each array.

<h3 id="async">Async</h3>

Run a callback over every item with a concurrency limit.

- [`mapAsync`](./src/map-async/map-async.ts) — Maps every item, running at most `concurrency` mapper calls at once.
- [`mapAsyncSettled`](./src/map-async-settled/map-async-settled.ts) — Maps every item and returns a settled entry for each one, in input order.
- [`filterAsync`](./src/filter-async/filter-async.ts) — Keeps the items whose predicate returns a truthy value, in input order.
- [`findAsync`](./src/find-async/find-async.ts) — Returns the first item, in input order, whose predicate returns a truthy value.
- [`someAsync`](./src/some-async/some-async.ts) — Reports whether any item's predicate returns a truthy value.
- [`everyAsync`](./src/every-async/every-async.ts) — Reports whether every item's predicate returns a truthy value.
- [`flatMapAsync`](./src/flat-map-async/flat-map-async.ts) — Maps every item and flattens the results one level, in input order.
- [`forEachAsync`](./src/for-each-async/for-each-async.ts) — Visits every item, running at most `concurrency` visitor calls at once.
- [`reduceAsync`](./src/reduce-async/reduce-async.ts) — Reduces the array from left to right, waiting for each step.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/develop/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/develop/LICENSE) © 2026 Subhajit Ghosh
