# `getVariance`

Returns the variance of the numbers in the array.

## Import

```ts
import { getVariance } from "@sgx4u/array";
```

## Signature

```ts
function getVariance<Item>(array: readonly Item[]): number | undefined;
function getVariance<Item>(
    getVarianceArguments: GetVarianceArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to measure. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

### `sample`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** When `true` or omitted, divide by `n - 1`. When `false`, divide by `n`. Defaults to `true`, as in `@sgx4u/number`.

## Examples

```ts
getVariance({ array: [1, 2, 3] });
// 1
getVariance({ array: [1, 2, 3], sample: false });
// 2 / 3
getVariance({ array: [5] });
// undefined
getVariance({ array: [5], sample: false });
// 0
```

## Edge cases

The default is the sample variance, as in `@sgx4u/number`: the sum of the squared distances from the mean, divided by `n - 1`. Fewer than two items then return `undefined`. `sample: false` gives the population variance, divided by `n`, so one item returns `0`. The mean stays finite when the running sum overflows. The rounding error of the mean is corrected, so values that share a large offset, such as ids near 1e13, stay accurate, and equal values return exactly `0`.

Returns the variance of the finite numbers in an array. A variance past `Number.MAX_VALUE`, such as for `[1e200, -1e200]`, is `Infinity`, not an error. `getStandardDeviation` scales its values and stays finite in that case.

When `[]`, or `array` is not an array, the result is `undefined`. For fewer than two items with the default `sample`, the result is `undefined`. For one item with `sample: false`, the result is `0`. When `sample` is not a boolean, the function throws `TypeError`. When an item or `by` result is not a finite number, the function throws `TypeError`. An invalid `by` or `sample` throws `TypeError` before the array is checked.

The input array is not mutated.
