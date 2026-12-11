# `getPowerSet`

Returns every subset, from the empty subset through the full array.

## Import

```ts
import { getPowerSet } from "@sgx4u/array/combinatorics";
```

## Signature

```ts
function getPowerSet<Item>(array: readonly Item[]): Item[][];
```

A value that is not an array returns `undefined`.

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The source array. Pass the array itself, not an arguments object.

## Examples

```ts
getPowerSet([1, 2]);
// [[], [1], [2], [1, 2]]
getPowerSet([]);
// [[]]
```

## Edge cases

A power set of `n` items has `2^n` subsets. The whole result is built at once, so an array of more than 19 items, which has more than 1,000,000 subsets, throws `RangeError` before anything is built.

Subsets are ordered by increasing size, and within a size by lexicographic index order.

For `[]`, the result is `[[]]`. For a non-array, the result is `undefined`. For two items, the result is the empty subset, each item alone, then both items.

Each subset is a new array. The input is not mutated.
