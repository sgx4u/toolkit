# `getMedian`

Returns the median of the numbers in the array.

## Import

```ts
import { getMedian } from "@sgx4u/array";
```

## Signature

```ts
function getMedian<Item>(array: readonly Item[]): number | undefined;
function getMedian<Item>(
    getMedianArguments: GetMedianArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to rank. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

## Examples

```ts
getMedian({ array: [3, 1, 2] });
// 2
getMedian({ array: [1, 2, 3, 4] });
// 2.5
getMedian({ array: [] });
// undefined
```

## Edge cases

An odd count returns the middle number. An even count returns the mean of the two central numbers.

Returns the median of the finite numbers in an array. The numbers are sorted on a copy.

When `[]`, or `array` is not an array, the result is `undefined`. One item returns that number. When an item or `by` result is not a finite number, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The input array is not mutated. Sorting uses a copy.
