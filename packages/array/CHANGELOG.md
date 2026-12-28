# @sgx4u/array

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: 134 functions for arrays and trees. The package ships ESM and CommonJS with types, depends only on other `@sgx4u` packages and needs Node 22.12 or newer.
    - Arrays: 120 functions that return new arrays: they group, chunk, join and sort by several keys, compare as sets, diff and patch, rank, sample, combine, and run async callbacks with a concurrency limit.
    - Trees: 14 functions for trees of plain objects. They build a tree from a flat list, paths or depths, and edit, sort, filter, search, list, draw and total it.
    - Coming from `@sgx4u/array-toolkit`: `getSum`, `getProduct`, `getMean`, `getMedian`, `getMode`, `getPercentile`, `getVariance`, `getStandardDeviation`, `getRunningTotals` and `binItems` are in `@sgx4u/number`.
