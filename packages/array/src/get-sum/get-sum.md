# `getSum`

Returns the sum of the numbers in the array.

## Import

```ts
import { getSum } from "@sgx4u/array";
```

## Signature

```ts
function getSum<Item>(array: readonly Item[]): number | undefined;
function getSum<Item>(
    getSumArguments: GetSumArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to add. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns the number to add. Omit it when the items are already finite numbers.

## Examples

```ts
getSum({ array: [1, 2, 3] });
// 6
getSum({ array: [] });
// 0
getSum({ array: [{ n: 1 }, { n: 2 }], by: "n" });
// 3
```

## Edge cases

Returns the sum of the finite numbers in an array. An empty array returns `0`. Items are added in order, so when the sum, or a partial sum on the way, passes `Number.MAX_VALUE`, the result is `Infinity` or `-Infinity`, not an error. `getSum({ array: [Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE] })` returns `Infinity`.

For `[]`, the result is `0`. When `array` is not an array, the result is `undefined`. When an item is not a finite number and `by` is omitted, the function throws `TypeError`. When `by` is not a property key or a function, the function throws `TypeError`. When `by` returns a non-finite value, the function throws `TypeError`. A sparse hole is `undefined` and throws `TypeError` when `by` is omitted. An invalid `by` throws `TypeError` before the array is checked.

The input array is not mutated.
