# `getMean`

Returns the arithmetic mean of the numbers in the array.

## Import

```ts
import { getMean } from "@sgx4u/array";
```

## Signature

```ts
function getMean<Item>(
    getMeanArguments: GetMeanArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to average.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

## Examples

```ts
getMean({ array: [1, 2, 3, 4] });
// 2.5
getMean({ array: [] });
// undefined
```

## Edge cases

Returns the arithmetic mean of the finite numbers in an array.

When `[]`, or `array` is not an array, the result is `undefined`. One item returns that number. When an item or `by` result is not a finite number, the function throws `TypeError`. When `by` is not an iteratee, the function throws `TypeError`.

The input array is not mutated.
