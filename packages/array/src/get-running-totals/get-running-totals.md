# `getRunningTotals`

Returns the inclusive prefix sums of the numbers in the array.

## Import

```ts
import { getRunningTotals } from "@sgx4u/array";
```

## Signature

```ts
function getRunningTotals<Item>(array: readonly Item[]): number[] | undefined;
function getRunningTotals<Item>(
    getRunningTotalsArguments: GetRunningTotalsArgumentsType<Item>,
): number[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to accumulate. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

## Examples

```ts
getRunningTotals({ array: [1, 2, 3] });
// [1, 3, 6]
getRunningTotals({ array: [] });
// undefined
```

## Edge cases

Returns the inclusive prefix sums of the finite numbers in an array. A total past `Number.MAX_VALUE` is `Infinity` or `-Infinity`, not an error, and the totals after it stay infinite.

When `[]`, or `array` is not an array, the result is `undefined`, not `[]`. When an item or `by` result is not a finite number, the function throws `TypeError`. When `by` is not an iteratee, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The result is a new array. The input is not mutated.
