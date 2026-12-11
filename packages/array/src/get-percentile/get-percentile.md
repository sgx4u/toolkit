# `getPercentile`

Returns a percentile of the numbers in the array.

## Import

```ts
import { getPercentile } from "@sgx4u/array";
```

## Signature

```ts
function getPercentile<Item>(
    getPercentileArguments: GetPercentileArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to rank.

### `percentile`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** A finite number from 0 through 100, inclusive.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

### `method`

- **Type:** `PercentileMethodType`
- **Required:** no
- **Default:** `"linear"`
- **Meaning:** `"linear"` or `"nearest"`. Defaults to `"linear"`.

## Examples

```ts
getPercentile({ array: [1, 2, 3, 4], percentile: 50 });
// 2.5
getPercentile({ array: [1, 2, 3, 4], percentile: 50, method: "nearest" });
// 3
getPercentile({ array: [9], percentile: 10 });
// 9
```

## Edge cases

`"linear"` (the default) interpolates between the floor and the ceiling. `"nearest"` uses `Math.round` on the rank. One item returns that number for every percentile from 0 through 100.

Returns a percentile of the finite numbers in an array. The numbers are sorted on a copy. The rank is `(percentile * (length - 1)) / 100`.

When `[]`, or `array` is not an array, the result is `undefined`. When `percentile` is `0` or `100`, the result is the minimum or the maximum. When `percentile` is outside 0 through 100, or not finite, the function throws `RangeError`. When `percentile` is not a number, the function throws `TypeError`. When `method` is not `"linear"` or `"nearest"`, the function throws `RangeError`. When an item or `by` result is not a finite number, the function throws `TypeError`. An invalid `percentile`, `method`, or `by` throws before the array is checked.

The input array is not mutated.
