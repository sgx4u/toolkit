# `getPermutations`

Returns ordered permutations in lexicographic index order.

## Import

```ts
import { getPermutations } from "@sgx4u/array/combinatorics";
```

## Signature

```ts
function getPermutations<Item>(array: readonly Item[]): Item[][] | undefined;
function getPermutations<Item>(
    getPermutationsArguments: GetPermutationsArgumentsType<Item>,
): Item[][] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to arrange. A bare array is the same as `{ array }`.

### `size`

- **Type:** `number`
- **Required:** no
- **Default:** The array length.
- **Meaning:** How many items are in each permutation. Defaults to the array length.

## Examples

```ts
getPermutations({ array: [1, 2, 3] });
// [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]

getPermutations({ array: [1, 2, 3], size: 0 });
// [[]]
```

## Edge cases

Permutations of `n` items are `n!`. A prefix of length `size` has `n! / (n - size)!` permutations. The whole result is built at once, so when that number is more than 1,000,000 the function throws `RangeError` before building anything. Ten items already have 3,628,800 permutations.

Arrangements are by index, so duplicate values can produce duplicate permutations.

When `size` is omitted, the result is every permutation of the full length. There are `n!` of them. When `size` is `0`, the result is `[[]]`. When `size` is greater than the length, the result is `[]`. When `array` is not an array, the result is `undefined`. Duplicate values are permuted by index, so the same values can repeat. When `size` is not a finite integer greater than or equal to 0, the function throws `TypeError` or `RangeError`. An invalid `size` throws before the array is checked.

The input is not mutated. Each permutation is a new array.
