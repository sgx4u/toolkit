<div align="center">
<h1 align="center">⚙️ @sgx4u/array ⚙️</h1>

<h3 align="center">Array helpers for grouping, sorting, sets, diffing, sampling and async work, and trees of plain objects: build, edit, search and total them.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/array` is for the work with lists and nested lists that the methods of `Array` leave to you. Every function is a named export of one entry point, so a bundler keeps only the ones you import. The only dependencies are other `@sgx4u` packages.

- [Arrays](#arrays) — group, chunk, sort by several keys, compare as sets, diff, sample, and run async callbacks with a limit.
- [Trees](#trees) — build a tree from a flat list, paths or depths, then edit, filter, search, list and total it.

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

<h2 id="arrays">Arrays</h2>

Grouping, chunking, sorting by several keys, set operations, diffs and patches, sampling, and async callbacks with a limit. Sums, averages and other statistics are in [`@sgx4u/number`](https://github.com/sgx4u/toolkit/tree/production/packages/number#readme).

<h3 id="arrays-usage">💡 Usage</h3>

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

<h3 id="arrays-conventions">📏 Conventions</h3>

- **`undefined` only where there is no answer.** A function returns the plain result, and `undefined` is in a return type only where an in-type input has no answer: the smallest item of an empty array, or `applyArrayPatch` with a patch that does not fit.
- **A value the function cannot use throws.** An in-type value such as a size of `0` or a fractional count throws `RangeError` with the message `<functionName>: <argument> must be <requirement>, received <value>`, for example `chunk: size must be a positive integer, received 0`, unless the JSDoc documents a natural result for it.
- **One size limit.** A call may create at most 1,000,000 items (or result arrays) from a count you pass, such as in `createRange`, `repeatArray`, `getCombinations` or `getPowerSet`. One more throws `RangeError` (`<functionName>: the call would create more than 1000000 items`) before anything is built. For `padArrayStart` and `padArrayEnd` the count is the items added. `joinByKey` uses the same limit for the pairs it would build, and `pivotRows` for the cells of its table. `createWindows` and `getWindowAggregates` have no limit.
- **Argument shape.** A function that needs only an array takes the bare array, such as `compact([1, null, 2])`. A function that needs more takes one flat object, such as `chunk({ array, size })`. A function whose other fields are all optional takes both forms. `createRange` also takes a bare number: `createRange(3)` is `[0, 1, 2]`.
- **Equality.** Items are equal by SameValueZero (`===` for ordinary values) unless you pass `equals`. `equals({ left, right })` gets the item from the earlier input as `left`.
- **`by`** is one property key or a function `(item, index, array) => value`. A dotted string such as `"address.city"` is one property name, not a path.
- **Async.** The async functions keep results in input order, run at most `concurrency` callbacks at once (default: all), and stop at an abort of `signal`. `stopOnError: false` waits for every item before it reports a failure; `mapAsyncSettled` always does. `someAsync`, `everyAsync` and `findAsync` resolve as soon as the answer is known, so with `stopOnError: false` they go on after a failure only until then. `reduceAsync` has neither option: it runs one step at a time and ends at the first failure.
- **Random.** `shuffleItems` and the sample functions take `random` or a `seed`. The same seed gives the same result in every version of the package.

<br />

<h2 id="trees">Trees</h2>

For trees of plain objects such as menus, folders and comment threads: build one from a flat list, from paths or from depths, add, move, remove and sort nodes, list its rows, filter it, map it, total it, and find the path to a node.

<h3 id="trees-usage">💡 Usage</h3>

```ts
import {
    buildTreeFromPaths,
    listTreeRows,
    moveTreeNode,
    removeTreeNodes,
} from "@sgx4u/array";

const files = buildTreeFromPaths(["src/a.ts", "src/b.ts", "docs/c.md"]);

listTreeRows(files).map((row) => `${"  ".repeat(row.depth)}${row.node.name}`);
// ["src", "  a.ts", "  b.ts", "docs", "  c.md"]

const moved = moveTreeNode({
    array: files,
    source: (node) => node.path === "src/b.ts",
    parent: (node) => node.path === "docs",
});

listTreeRows(moved ?? []).map((row) => row.node.name);
// ["src", "a.ts", "docs", "c.md", "b.ts"]

removeTreeNodes({ array: files, predicate: (node) => node.name === "src" });
// [
//     {
//         name: "docs",
//         path: "docs",
//         children: [{ name: "c.md", path: "docs/c.md", children: [] }],
//     },
// ]
```

<h3 id="trees-conventions">📏 Conventions</h3>

- **No errors of its own.** A call that cannot be done gives `undefined`. The one exception is `formatTree`, which throws a `RangeError` when its text is longer than a string can be.
- **A tree is an array of roots.** Each node is an object with a `children` array. Pass `childrenKey` when yours has another name. A node without children is a leaf.
- **Write children where you read them.** Set `childrenKey` to the property `getChildren` reads, because the functions that edit, filter or map a forest write the children under `childrenKey` and otherwise leave that property with the old ones, which a nested source such as `node.nested.list` always does.
- **Callbacks get the position.** A predicate or mapper takes the node, then `{ depth, parent, index }`. `sortTree` compares two nodes, and `aggregateTree` takes one object with the node, its position and the values of its children.
- **Any depth.** The functions use their own stack, so 100,000 levels do not overflow the call stack. The text of `formatTree` grows with the square of the depth, so a chain of more than about 16,000 levels does not fit in a string.
- **No cycles in a built tree.** A tree that contains itself is not detected, and the walk does not end. `buildTree`, `buildTreeFromPaths` and `buildTreeFromDepths` never make one.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function. What differs is in the section of its topic.

- **Nothing is mutated.** No function changes its input, and every array or object it makes is a new one.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/FUNCTIONS.md) lists all 134 in one table; `pnpm functions` writes it and these lines.

<h3 id="arrays-functions">Arrays</h3>

<h4 id="arrays-check-and-convert">Check and convert</h4>

Test a value, or turn it into an array.

- [`ensureArray`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/ensure-array/ensure-array.ts) — Returns `value` as a new array.
- [`isArrayLike`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-array-like/is-array-like.ts) — Reports whether `value` is a string or an object with a safe non-negative integer `length`.
- [`isNonEmptyArray`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-non-empty-array/is-non-empty-array.ts) — Reports whether `value` is an array with at least one item.
- [`isTypedArray`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-typed-array/is-typed-array.ts) — Reports whether `value` is a typed array.
- [`compact`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/compact/compact.ts) — Returns a new array without the falsy items.

<h4 id="arrays-take-drop-and-split">Take, drop and split</h4>

Cut an array into the part you want.

- [`takeWhile`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/take-while/take-while.ts) — Returns the leading run of items that satisfy `predicate`.
- [`takeLastWhile`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/take-last-while/take-last-while.ts) — Returns the trailing run of items that satisfy `predicate`.
- [`dropWhile`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/drop-while/drop-while.ts) — Drops the leading run of items that satisfy `predicate` and returns the rest.
- [`dropLastWhile`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/drop-last-while/drop-last-while.ts) — Drops the trailing run of items that satisfy `predicate` and returns the rest.
- [`splitAt`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/split-at/split-at.ts) — Splits an array into the items before `index` and the items from `index` on.
- [`splitWhen`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/split-when/split-when.ts) — Splits an array at the first item that satisfies `predicate`.
- [`getItemsAt`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-items-at/get-items-at.ts) — Returns the items at `indexes`, in the order of `indexes`.
- [`getPageItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-page-items/get-page-items.ts) — Returns the items on one page and nothing else.
- [`paginate`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/paginate/paginate.ts) — Returns one page of items plus the metadata for a pager.
- [`getPaginationRange`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-pagination-range/get-pagination-range.ts) — Returns the page numbers and gaps a pager shows.

<h4 id="arrays-chunk-group-and-partition">Chunk, group and partition</h4>

Break an array into groups or windows.

- [`chunk`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/chunk/chunk.ts) — Splits an array into consecutive groups of `size` items.
- [`chunkBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/chunk-by/chunk-by.ts) — Splits an array into groups of consecutive items that share a key.
- [`chunkWhen`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/chunk-when/chunk-when.ts) — Splits an array into groups of consecutive items, starting a new group where `shouldSplit` is true for two neighbours.
- [`chunkByWeight`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/chunk-by-weight/chunk-by-weight.ts) — Splits an array into consecutive groups whose total weight stays within `maximumWeight`.
- [`groupBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/group-by/group-by.ts) — Groups items by a key.
- [`groupByKeys`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/group-by-keys/group-by-keys.ts) — Groups items once for each key, nesting one record per key.
- [`groupLinkedItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/group-linked-items/group-linked-items.ts) — Groups items that share at least one key, directly or through other items.
- [`pivotRows`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/pivot-rows/pivot-rows.ts) — Turns a list of records into a table with one row for each `row` key and one column for each `column` key.
- [`indexBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/index-by/index-by.ts) — Keeps one item for each key.
- [`orderByKeys`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/order-by-keys/order-by-keys.ts) — Returns one item per key, in the order of `keys`.
- [`countBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/count-by/count-by.ts) — Counts items by a key.
- [`partition`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/partition/partition.ts) — Splits an array into the items that satisfy `predicate` and the items that do not.
- [`partitionBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/partition-by/partition-by.ts) — Places each item in the array of the first predicate that accepts it.
- [`createWindows`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/create-windows/create-windows.ts) — Copies windows of `size` items that start at `0`, `step`, `2 * step`, and so on.
- [`getWindowAggregates`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-window-aggregates/get-window-aggregates.ts) — Computes a value for each sliding window of an array.
- [`distributeItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/distribute-items/distribute-items.ts) — Deals items into `groupCount` groups by always giving the next item to the lightest group.

<h4 id="arrays-unique-count-and-sets">Unique, count and sets</h4>

Find duplicates, count items and compare arrays as sets.

- [`getUniqueItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-unique-items/get-unique-items.ts) — Drops duplicate items, keeping the first or last occurrence.
- [`getUniqueItemsBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-unique-items-by/get-unique-items-by.ts) — Drops items whose `by` result was already seen, keeping the first or last.
- [`getUniqueSorted`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-unique-sorted/get-unique-sorted.ts) — Drops items that match the item just before them in an already sorted array.
- [`findDuplicateItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/find-duplicate-items/find-duplicate-items.ts) — Returns the first occurrence of each value that appears more than once.
- [`findDuplicateIndexes`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/find-duplicate-indexes/find-duplicate-indexes.ts) — Returns every index of each value that appears more than once.
- [`findIndexes`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/find-indexes/find-indexes.ts) — Returns every index whose item satisfies `predicate`, in ascending order.
- [`countOccurrences`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/count-occurrences/count-occurrences.ts) — Counts the items equal to `value`.
- [`getFrequencies`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-frequencies/get-frequencies.ts) — Returns how often each distinct value appears, in first-seen order.
- [`getUnion`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-union/get-union.ts) — Keeps the first-seen item from every array.
- [`getIntersection`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-intersection/get-intersection.ts) — Keeps the unique items of the first array that appear in every other array.
- [`getDifference`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-difference/get-difference.ts) — Keeps the unique items of `array` that appear in none of `others`.
- [`getSymmetricDifference`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-symmetric-difference/get-symmetric-difference.ts) — Keeps the items that occur in an odd number of the arrays.
- [`isDisjoint`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-disjoint/is-disjoint.ts) — Reports whether two arrays share no item.
- [`isSubset`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-subset/is-subset.ts) — Reports whether every item of `array` appears in `of`.
- [`isSuperset`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-superset/is-superset.ts) — Reports whether `array` contains every item of `of`.
- [`getJaccardSimilarity`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-jaccard-similarity/get-jaccard-similarity.ts) — Returns the Jaccard similarity of two arrays as sets.
- [`isUnique`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-unique/is-unique.ts) — Reports whether no two items are equal.
- [`isEqualArray`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-equal-array/is-equal-array.ts) — Reports whether two arrays have the same length and equal items in the same order.
- [`isPermutationOf`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-permutation-of/is-permutation-of.ts) — Reports whether two arrays hold the same items the same number of times.

<h4 id="arrays-sort-and-search">Sort and search</h4>

Sort by one or more keys, and search or merge sorted arrays.

- [`sortBy`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sort-by/sort-by.ts) — Sorts a copy of `array` by one or more keys.
- [`sortByOrder`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sort-by-order/sort-by-order.ts) — Sorts a copy of `array` to follow a list of keys, such as `["urgent", "high", "low"]`.
- [`getRanks`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-ranks/get-ranks.ts) — Returns the rank of each item, in input order, starting at 1.
- [`sortNatural`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sort-natural/sort-natural.ts) — Sorts a copy of `array` so that number-like parts of text compare as numbers: `"item2"` comes before `"item10"`.
- [`createComparator`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/create-comparator/create-comparator.ts) — Builds a comparator for `Array.prototype.sort` from the same keys and options `sortBy` takes.
- [`isSorted`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/is-sorted/is-sorted.ts) — Reports whether `array` is already in the order `sortBy` would give it.
- [`binarySearch`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/binary-search/binary-search.ts) — Returns the lowest index of an item whose key ties with the key of `value` in a sorted array, or `undefined` when there is none.
- [`getSortedInsertIndex`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-sorted-insert-index/get-sorted-insert-index.ts) — Returns the lowest index at which `value` can be inserted into a sorted array and keep it sorted.
- [`getSortedLastInsertIndex`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-sorted-last-insert-index/get-sorted-last-insert-index.ts) — Returns the highest index at which `value` can be inserted into a sorted array and keep it sorted.
- [`insertSorted`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/insert-sorted/insert-sorted.ts) — Returns a copy of a sorted array with `value` inserted in its place.
- [`mergeSorted`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/merge-sorted/merge-sorted.ts) — Merges two sorted arrays into one sorted array.
- [`getTopItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-top-items/get-top-items.ts) — Returns the `count` highest items by one or more keys, best first.
- [`sortTopologically`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sort-topologically/sort-topologically.ts) — Orders items so each comes after the items it depends on.
- [`getDependencyLevels`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-dependency-levels/get-dependency-levels.ts) — Groups items into levels that can run one after another, where the items of one level do not depend on each other.
- [`getOrderKeyBetween`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-order-key-between/get-order-key-between.ts) — Returns a key that sorts strictly between two keys by plain code-unit order.
- [`getOrderKeysBetween`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-order-keys-between/get-order-keys-between.ts) — Returns `count` keys in ascending order that all sort between two keys.

<h4 id="arrays-update-without-mutating">Update without mutating</h4>

Return a changed copy.

- [`updateAt`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/update-at/update-at.ts) — Replaces the item at an index.
- [`updateWhere`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/update-where/update-where.ts) — Updates the first matching item, or every match.
- [`replaceItem`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/replace-item/replace-item.ts) — Replaces the first item equal to `item`, or every equal item.
- [`toggleItem`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/toggle-item/toggle-item.ts) — Removes every item equal to `item`, or inserts `item` when none is equal.
- [`removeAtIndexes`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/remove-at-indexes/remove-at-indexes.ts) — Removes the items at the listed indexes.
- [`removeItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/remove-items/remove-items.ts) — Removes the items that match a predicate or equal one of `values`.
- [`moveItem`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/move-item/move-item.ts) — Moves the item at `from` so that it has the index `to` in the result.
- [`moveItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/move-items/move-items.ts) — Moves the items at `indexes` together, so that the first of them has the index `to` in the result.
- [`swapItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/swap-items/swap-items.ts) — Swaps the items at two indexes.
- [`rotateItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/rotate-items/rotate-items.ts) — Rotates the items of an array by `steps` and returns a new array.
- [`padArrayStart`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/pad-array-start/pad-array-start.ts) — Pads the start of an array with `value` up to `length` and returns a new array.
- [`padArrayEnd`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/pad-array-end/pad-array-end.ts) — Pads the end of an array with `value` up to `length` and returns a new array.
- [`repeatArray`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/repeat-array/repeat-array.ts) — Joins `times` copies of an array end to end and returns a new array.
- [`cycleItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/cycle-items/cycle-items.ts) — Takes `count` items from an array, starting over after the last one.
- [`intersperse`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/intersperse/intersperse.ts) — Places a separator between the items of an array and returns a new array.
- [`joinItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/join-items/join-items.ts) — Joins the formatted items into one string.
- [`upsertByKey`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/upsert-by-key/upsert-by-key.ts) — Merges incoming items into an array by key.

<h4 id="arrays-zip-interleave-and-flatten">Zip, interleave and flatten</h4>

Combine arrays, or reshape rows.

- [`zip`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/zip/zip.ts) — Builds tuples from the items at the same index in each array.
- [`zipWith`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/zip-with/zip-with.ts) — Combines the items at the same index of each array with `combine`.
- [`unzip`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/unzip/unzip.ts) — Turns an array of rows into columns.
- [`unzipWith`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/unzip-with/unzip-with.ts) — Turns rows into columns and combines each column with `combine`.
- [`interleave`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/interleave/interleave.ts) — Reads arrays in round-robin order and returns a new array.
- [`joinByKey`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/join-by-key/join-by-key.ts) — Joins two arrays on a key, as a SQL join does.

<h4 id="arrays-numbers-and-ranges">Numbers and ranges</h4>

Find the smallest and largest item, keep every step of a reduction, and build ranges.

- [`scanItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/scan-items/scan-items.ts) — Returns every accumulated value of a left-to-right reduction, one per item.
- [`getMin`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-min/get-min.ts) — Returns the first smallest item of an array.
- [`getMax`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-max/get-max.ts) — Returns the first largest item of an array.
- [`getExtent`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-extent/get-extent.ts) — Returns the first smallest and the first largest item of an array.
- [`createRange`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/create-range/create-range.ts) — Builds a range of numbers from `start` by `step`.
- [`getConsecutiveRanges`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-consecutive-ranges/get-consecutive-ranges.ts) — Groups numbers into runs of consecutive integers.

<h4 id="arrays-random">Random</h4>

Shuffle and sample, repeatably with a `seed`.

- [`shuffleItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/shuffle-items/shuffle-items.ts) — Returns a new array with the same items in a random order.
- [`sampleItem`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sample-item/sample-item.ts) — Returns one item chosen uniformly from the array.
- [`sampleItems`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sample-items/sample-items.ts) — Returns up to `count` distinct items in random order, without replacement.
- [`sampleWeighted`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sample-weighted/sample-weighted.ts) — Draws items with probability proportional to their weight.

<h4 id="arrays-diff-and-patch">Diff and patch</h4>

Compare two arrays and apply the difference.

- [`diffArrays`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/diff-arrays/diff-arrays.ts) — Returns the items added to and removed from `first` to reach `second`.
- [`diffArraysByKey`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/diff-arrays-by-key/diff-arrays-by-key.ts) — Compares two arrays by key.
- [`diffArraySequence`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/diff-array-sequence/diff-array-sequence.ts) — Returns a patch that turns `first` into `second`.
- [`applyArrayPatch`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/apply-array-patch/apply-array-patch.ts) — Applies a patch to an array and returns the new array.
- [`getLongestCommonPrefix`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-longest-common-prefix/get-longest-common-prefix.ts) — Returns the leading items that two arrays share.
- [`getLongestCommonSuffix`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-longest-common-suffix/get-longest-common-suffix.ts) — Returns the trailing items that two arrays share.
- [`getLongestCommonSubsequence`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-longest-common-subsequence/get-longest-common-subsequence.ts) — Returns one longest common subsequence of two arrays.

<h4 id="arrays-combinatorics">Combinatorics</h4>

Build every combination, permutation or pair.

- [`getCombinations`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-combinations/get-combinations.ts) — Returns every combination of `size` items, in lexicographic index order.
- [`getPermutations`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-permutations/get-permutations.ts) — Returns every ordered arrangement of `size` items, in lexicographic index order.
- [`getPowerSet`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-power-set/get-power-set.ts) — Returns every subset, from the empty subset through the full array.
- [`getPairs`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-pairs/get-pairs.ts) — Returns every unordered pair of items, in lexicographic index order.
- [`getCartesianProduct`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/get-cartesian-product/get-cartesian-product.ts) — Returns every tuple that takes one item from each array.

<h4 id="arrays-async">Async</h4>

Run a callback over every item with a concurrency limit.

- [`mapAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/map-async/map-async.ts) — Maps every item, running at most `concurrency` mapper calls at once.
- [`mapAsyncSettled`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/map-async-settled/map-async-settled.ts) — Maps every item and returns a settled entry for each one, in input order.
- [`filterAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/filter-async/filter-async.ts) — Keeps the items whose predicate returns a truthy value, in input order.
- [`findAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/find-async/find-async.ts) — Returns the first item, in input order, whose predicate returns a truthy value.
- [`someAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/some-async/some-async.ts) — Reports whether any item's predicate returns a truthy value.
- [`everyAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/every-async/every-async.ts) — Reports whether every item's predicate returns a truthy value.
- [`flatMapAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/flat-map-async/flat-map-async.ts) — Maps every item and flattens the results one level, in input order.
- [`forEachAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/for-each-async/for-each-async.ts) — Visits every item, running at most `concurrency` visitor calls at once.
- [`reduceAsync`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/reduce-async/reduce-async.ts) — Reduces the array from left to right, waiting for each step.

<h3 id="trees-functions">Trees</h3>

<h4 id="trees-build">Build and list</h4>

Go from a flat list, paths or rows with depths to a tree and back.

- [`buildTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/build-tree/build-tree.ts) — Builds a forest from flat items that each name an id and a parent id.
- [`buildTreeFromPaths`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/build-tree-from-paths/build-tree-from-paths.ts) — Builds a forest of folders and files from a list of paths.
- [`buildTreeFromDepths`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/build-tree-from-depths/build-tree-from-depths.ts) — Builds a forest from items in display order that each carry a depth.
- [`flattenTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/flatten-tree/flatten-tree.ts) — Lists every node of a forest in depth-first pre-order.
- [`listTreeRows`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/list-tree-rows/list-tree-rows.ts) — Lists the rows a tree view shows, in display order, each with its depth, parent and place among its siblings.
- [`formatTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/format-tree/format-tree.ts) — Draws a forest as text with lines between the nodes, as the `tree` command draws folders.

<h4 id="trees-edit">Edit</h4>

Get a copy of a tree with nodes added, moved, removed or reordered.

- [`insertTreeNode`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/insert-tree-node/insert-tree-node.ts) — Returns a copy of a forest with one node added under a parent, or as a root.
- [`moveTreeNode`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/move-tree-node/move-tree-node.ts) — Returns a copy of a forest with one node, and its descendants, moved to another place.
- [`removeTreeNodes`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/remove-tree-nodes/remove-tree-nodes.ts) — Removes every matching node of a forest, together with its descendants.
- [`sortTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/sort-tree/sort-tree.ts) — Returns a copy of a forest with the siblings of every level sorted.

<h4 id="trees-change">Filter and compute</h4>

Make another tree with the same shape or with fewer nodes, or compute a value for each node.

- [`filterTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/filter-tree/filter-tree.ts) — Filters a forest, keeping the ancestors of every match.
- [`mapTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/map-tree/map-tree.ts) — Maps every node of a forest and keeps the same shape.
- [`aggregateTree`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/aggregate-tree/aggregate-tree.ts) — Computes a value for every node of a forest from the values of its children, from the leaves up.

<h4 id="trees-search">Search</h4>

Find a node and its ancestors.

- [`findTreePath`](https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/find-tree-path/find-tree-path.ts) — Returns the nodes from the root to the first match in depth-first pre-order.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
