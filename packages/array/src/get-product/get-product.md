# `getProduct`

Returns the product of the numbers in the array.

## Import

```ts
import { getProduct } from "@sgx4u/array";
```

## Signature

```ts
function getProduct<Item>(array: readonly Item[]): number | undefined;
function getProduct<Item>(
    getProductArguments: GetProductArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to multiply. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns the number to multiply. Omit it when the items are already finite numbers.

## Examples

```ts
getProduct({ array: [2, 3, 4] });
// 24
getProduct({ array: [] });
// 1
getProduct({ array: [0, 5] });
// 0
```

## Edge cases

Returns the product of the finite numbers in an array. An empty array returns `1`. Items are multiplied in order, so when the product, or a partial product on the way, passes `Number.MAX_VALUE`, the result is `Infinity` or `-Infinity`, not an error. `getProduct({ array: [1e200, 1e200, 1e-200] })` returns `Infinity`. A `0` anywhere still gives `0` or `-0`, with the sign of the true product, not `NaN`.

For `[]`, the result is `1`. When `array` is not an array, the result is `undefined`. When an item is not a finite number and `by` is omitted, the function throws `TypeError`. When `by` is not an iteratee, or does not return a finite number, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The input array is not mutated.
