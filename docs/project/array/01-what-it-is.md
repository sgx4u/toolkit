<div align="center">
<h1 align="center">🧺 What @sgx4u/array Is 🧺</h1>

<h3 align="center">Immutable array helpers for everyday data work.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 2" />
    <img src="https://img.shields.io/badge/PACKAGE-16a34a?style=for-the-badge&labelColor=353535" alt="Package" />
</p>
</div>

<br />

<h2 id="in-one-paragraph">💡 In one paragraph</h2>

`@sgx4u/array` is a set of 112 functions for the array jobs that `map`, `filter` and `sort` leave you to write yourself: group items, split them into pages, sort by several keys, compare two arrays as sets, diff them, take a weighted sample, or run an async callback over every item without starting a thousand at once. It never changes the array you give it, and it has no dependencies.

<br />

<h2 id="what-you-can-do">🧩 What you can do with it</h2>

- Check a value, and clean an array of empty items
- Take, drop and split
- Chunk, group, index and partition
- Find duplicates, count items and use arrays as sets
- Sort by several keys, and search or merge sorted arrays
- Update an array without mutating it
- Zip, interleave and flatten
- Add up, average and bin numbers, and build ranges
- Shuffle and sample, repeatably with a seed
- Diff two arrays and apply the patch
- Build combinations, permutations and pairs
- Map, filter and reduce asynchronously with a concurrency limit

Each area has its own list in the [Functions section of the package README](../../../packages/array/README.md#functions).

<br />

<h2 id="design">🚧 What it is built on</h2>

- It adds something over the language. A function is here only when it does more than one built-in does.
- It trusts your types. A function takes what its types say, and TypeScript reports a wrong call. See [How it works](./02-how-it-works.md#types).
- It reads one property per key. `by: "address.city"` reads the property whose name is `address.city`.
- Every option goes on the call. If you want the same `equals` or `locale` everywhere, write a small wrapper function.

<br />

<h2 id="where-it-stands">📍 Where it stands</h2>

Version 1.0.0 is on npm as [`@sgx4u/array`](https://www.npmjs.com/package/@sgx4u/array). What each version changed is in the package's [changelog](../../../packages/array/CHANGELOG.md).

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-how-it-works.md"><b>Next: How it works →</b></a>
</p>
