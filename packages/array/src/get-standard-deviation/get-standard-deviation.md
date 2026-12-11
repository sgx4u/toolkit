# `getStandardDeviation`

Returns the standard deviation of the numbers in the array.

## Import

```ts
import { getStandardDeviation } from "@sgx4u/array";
```

## Signature

```ts
function getStandardDeviation<Item>(array: readonly Item[]): number | undefined;
function getStandardDeviation<Item>(
    getStandardDeviationArguments: GetStandardDeviationArgumentsType<Item>,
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
- **Meaning:** When `true` or omitted, use the sample variance. When `false`, use the population variance. Defaults to `true`, as in `@sgx4u/number`.

## Examples

```ts
getStandardDeviation({ array: [1, 2, 3] });
// 1
getStandardDeviation({ array: [4] });
// undefined
getStandardDeviation({ array: [4], sample: false });
// 0
getStandardDeviation({ array: [] });
// undefined
```

## Edge cases

Returns the square root of the variance. The `sample` rule matches `getVariance`: sample variance by default, and `undefined` when a sample variance needs two items and fewer are present.

When the variance is `undefined`, the result is `undefined`. When `[]`, or `array` is not an array, the result is `undefined`. For fewer than two items with the default `sample`, the result is `undefined`. For one item with `sample: false`, the result is `0`. When an item or `by` result is not a finite number, the function throws `TypeError`. When `sample` is not a boolean, the function throws `TypeError`. Deviations too large or too small to square are scaled first, so the result is finite and above 0 whenever the standard deviation itself can be represented, even when the variance cannot. The rounding error of the mean is corrected, as in `getVariance`, so values that share a large offset stay accurate and equal values return exactly `0`. An invalid `by` or `sample` throws `TypeError` before the array is checked.

The input array is not mutated.
