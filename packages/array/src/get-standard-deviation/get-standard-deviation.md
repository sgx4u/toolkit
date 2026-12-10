# `getStandardDeviation`

Returns the standard deviation of the numbers in the array.

## Import

```ts
import { getStandardDeviation } from "@sgx4u/array";
```

## Signature

```ts
function getStandardDeviation<Item>(
    getStandardDeviationArguments: GetStandardDeviationArgumentsType<Item>,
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
- **Meaning:** When `true`, use the sample variance. Defaults to `false`.

## Examples

```ts
getStandardDeviation({ array: [1, 2, 3], sample: true });
// 1
getStandardDeviation({ array: [4] });
// 0
getStandardDeviation({ array: [] });
// undefined
```

## Edge cases

Returns the square root of the variance. The `sample` rule matches `getVariance`: population variance by default, and `undefined` when a sample variance needs two items and fewer are present.

When the variance is `undefined`, the result is `undefined`. When `[]`, or `array` is not an array, the result is `undefined`. For one item, population, the result is `0`. For fewer than two items, `sample: true`, the result is `undefined`. When an item or `by` result is not a finite number, the function throws `TypeError`. When `sample` is not a boolean, the function throws `TypeError`.

The input array is not mutated.
