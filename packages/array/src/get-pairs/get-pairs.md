# `getPairs`

Returns every unordered pair, in lexicographic index order.

## Import

```ts
import { getPairs } from "@sgx4u/array/combinatorics";
```

## Signature

```ts
function getPairs<Item>(array: readonly Item[]): Array<[Item, Item]>;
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
getPairs([1, 2, 3]);
// [[1, 2], [1, 3], [2, 3]]
getPairs([1]);
// []
```

## Edge cases

This is the combinations of size 2. The number of pairs in `n` items is `n * (n - 1) / 2`.

For fewer than two items, the result is `[]`. For a non-array, the result is `undefined`. The whole result is built at once, so an array of more than 1,414 items, which has more than 1,000,000 pairs, throws `RangeError` before anything is built.

Each pair is a new tuple. The input is not mutated.
