<div align="center">
<h1 align="center">⚙️ How @sgx4u/array Works ⚙️</h1>

<h3 align="center">The rules every function follows, with an example of each.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Your input is never changed](#immutable)
- [The types are the contract](#types)
- [A value it cannot use throws](#range-errors)
- [One size limit](#size-limit)
- [How you pass arguments](#arguments)
- [Equality and keys](#equality)
- [Sorting](#sorting)
- [Numbers](#numbers)
- [Random](#random)
- [Async](#async)
- [What you can import](#import)

<br />

<h2 id="immutable">🧊 Your input is never changed</h2>

No function mutates an array you pass in, and every array result is a new array. A function that has nothing to change still hands back a copy, so you can sort or push to the result without touching the original.

<br />

<h2 id="types">📐 The types are the contract</h2>

A function takes what its types say and returns the plain result. TypeScript tells you about a wrong call; the function does not check at run time. The functions that do arithmetic, such as `getSum` and `getMean`, take an array of numbers, or any array with a `by` that reads a number: `getSum(["1", "2"])` does not compile.

`undefined` appears in a return type only where a valid input has no answer. The mean of an empty array is such a case, and so is `applyArrayPatch` with a patch that does not fit the array:

```ts
import { getMean } from "@sgx4u/array";

getMean([1, 2, 3, 4]); // 2.5
getMean([]); // undefined
```

If your data is not checked yet, such as parsed JSON, check it before the call.

<br />

<h2 id="range-errors">🚫 A value it cannot use throws</h2>

Some values have the right type but make no sense, such as a chunk size of `0` or a fractional count. The function throws `RangeError`. For a count, size or index the message reads `<functionName>: <argument> must be <requirement>, received <value>`:

```ts
import { chunk } from "@sgx4u/array";

chunk({ array: [1, 2, 3], size: 0 });
// RangeError: chunk: size must be a positive integer, received 0
```

A few such values have a documented natural result instead of an error. Each function's JSDoc says which.

<br />

<h2 id="size-limit">🛑 One size limit</h2>

A call may create at most 1,000,000 items (or result arrays) from a count you pass. One more throws `RangeError` before anything is built, so a mistake fails fast instead of hanging. For `padArrayStart` and `padArrayEnd` the count is the items they add.

```ts
import { createRange } from "@sgx4u/array";

createRange({ end: 2_000_000 });
// RangeError: createRange: the call would create more than 1000000 items
```

A result that grows only with an array you already hold, such as the groups of `chunk`, `createWindows` or `getWindowAggregates`, is not limited.

<br />

<h2 id="arguments">🧾 How you pass arguments</h2>

- A function that needs only an array takes the bare array: `getMean([1, 2, 3])`.
- A function that needs more takes one flat object: `chunk({ array, size: 2 })`.
- A function whose other fields are all optional takes both: `getMin([3, 1, 2])` and `getMin({ array: users, by: "age" })`.
- `createRange` also takes a bare number: `createRange(3)` is `createRange({ end: 3 })`, which gives `[0, 1, 2]`.
- Callbacks that take a whole row or column get it as one array, as in `zipWith`'s `combine(items, index)`.

<br />

<h2 id="equality">⚖️ Equality and keys</h2>

Items are equal by SameValueZero, which is `===` for ordinary values. Pass `equals` to change that. It gets the item from the earlier input as `left`:

```ts
import { getUniqueItems } from "@sgx4u/array";

getUniqueItems({
    array: [{ id: 1 }, { id: 1 }, { id: 2 }],
    equals: ({ left, right }) => left.id === right.id,
});
// [{ id: 1 }, { id: 2 }]
```

`by` is one property key or a function, and a dotted string is one property name, not a path:

```ts
import { getUniqueItemsBy } from "@sgx4u/array";

const users = [
    { name: "Cy", age: 30 },
    { name: "Ann", age: 25 },
    { name: "Bo", age: 30 },
];

getUniqueItemsBy({ array: users, by: "age" });
// [{ name: "Cy", age: 30 }, { name: "Ann", age: 25 }]
```

When a set function such as `getUnion` gets both `by` and `equals`, `by` wins: the keys it reads compare with SameValueZero.

<br />

<h2 id="sorting">🔤 Sorting</h2>

`sortBy` takes several keys, and a later key only breaks a tie. The sort is stable. Every sort, merge and sorted search takes the same options (`direction`, `locale`, `numeric`, `sensitivity`, `nulls`), so an array you sorted by one key can be searched with the same options:

```ts
import { binarySearch, sortBy } from "@sgx4u/array";

const sorted = sortBy({
    array: ["item10", "item2", "item1"],
    keys: [(text) => text],
    numeric: true,
});
// ["item1", "item2", "item10"]

binarySearch({
    array: sorted,
    value: "item2",
    by: (text) => text,
    numeric: true,
});
// 1
```

<br />

<h2 id="numbers">🔢 Numbers</h2>

`getVariance` and `getStandardDeviation` give the sample value by default; pass `sample: false` for the population.

`createRange` and `binItems` build their numbers from whole numbers at the decimal scale of what you passed, so you get the decimals you meant:

```ts
import { createRange } from "@sgx4u/array";

createRange({ start: 0, end: 1, step: 0.1 });
// [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
```

<br />

<h2 id="random">🎲 Random</h2>

`shuffleItems`, `sampleItem`, `sampleItems` and `sampleWeighted` use `Math.random` unless you pass `random` (a function that returns a number in `[0, 1)`) or a `seed`. A seed gives the same result on every run and in every version of the package, so you can store one and replay it. If you pass both, `seed` wins.

<br />

<h2 id="async">⏳ Async</h2>

The async functions keep their output in input order and run at most `concurrency` callbacks at once; the default is all of them, so pass a number for a large array. `reduceAsync` is the exception: it has no `concurrency` and runs one step at a time.

- `someAsync`, `everyAsync` and `findAsync` resolve as soon as the answer is known.
- An aborted `signal` rejects the call with the signal's reason.
- With `stopOnError: true` (the default) the first failure rejects the call. With `false` every item finishes, and the call rejects with an `AggregateError` whose `errors` are the failures in input order.
- `mapAsyncSettled` never rejects because a callback failed; it reports that item as `rejected`.

```ts
import { mapAsync } from "@sgx4u/array";

await mapAsync({
    array: [3, 1, 2],
    mapper: async (item) => item * 2,
    concurrency: 2,
});
// [6, 2, 4]
```

<br />

<h2 id="import">📦 What you can import</h2>

One entry point, `@sgx4u/array`. Every function is a named export, and the package has no side effects, so a bundler keeps only what you import. The package has no dependencies. Every function is listed in the [Functions section of the package README](../../../packages/array/README.md#functions); the JSDoc above each one documents it, and the arguments are described on the fields of its `.type.ts`.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
