# `getVariance`

Returns the variance of the numbers in the array.

## Import

```ts
import { getVariance } from "@sgx4u/array";
```

## Signature

```ts
function getVariance<Item>(
    getVarianceArguments: GetVarianceArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to measure.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

### `sample`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, divide by `n - 1`. Defaults to `false`.

## Examples

```ts
getVariance({ array: [1, 2, 3] });
// 2 / 3
getVariance({ array: [1, 2, 3], sample: true });
// 1
getVariance({ array: [5] });
// 0
getVariance({ array: [5], sample: true });
// undefined
```

## Edge cases

The default is the population variance: the mean of the squared distances from the mean, divided by `n`. One item then returns `0`. `sample: true` divides by `n - 1` and returns `undefined` when fewer than two items are present.

Returns the variance of the finite numbers in an array.

When `[]`, or `array` is not an array, the result is `undefined`. For one item, population variance, the result is `0`. For fewer than two items, `sample: true`, the result is `undefined`. When `sample` is not a boolean, the function throws `TypeError`. When an item or `by` result is not a finite number, the function throws `TypeError`.

The input array is not mutated.
