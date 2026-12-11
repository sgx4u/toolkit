# `getCombinations`

Returns combinations in lexicographic index order.

## Import

```ts
import { getCombinations } from "@sgx4u/array/combinatorics";
```

## Signature

```ts
function getCombinations<Item>(
    getCombinationsArguments: GetCombinationsArgumentsType<Item>,
): Item[][] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to choose from.

### `size`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** How many items are in each combination. A finite integer greater than or equal to 0.

## Examples

```ts
getCombinations({ array: [1, 2, 3], size: 2 });
// [[1, 2], [1, 3], [2, 3]]

getCombinations({ array: [1, 2, 3], size: 0 });
// [[]]
```

## Edge cases

The number of combinations of `n` items taken `size` at a time is `n! / (size! * (n - size)!)`. The whole result is built at once, so when that number is more than 1,000,000, or the combinations would hold more than 10,000,000 items in all, the function throws `RangeError` before building anything.

Each combination is a new array of items taken by increasing index.

When `size` is `0`, the result is `[[]]`. When `size` is greater than the length, the result is `[]`. When `array` is not an array, the result is `undefined`. When `size` is negative, fractional, or not finite, the function throws `RangeError`. When `size` is not a number, the function throws `TypeError`. An invalid `size` throws before the array is checked. Duplicate values at different indexes can both appear.

The input is not mutated.
