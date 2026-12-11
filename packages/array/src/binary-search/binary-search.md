# `binarySearch`

Returns the leftmost index of `value` in a sorted array.

## Import

```ts
import { binarySearch, type BinarySearchArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function binarySearch<Item>(
    binarySearchArguments: BinarySearchArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** A sorted array. It is not mutated.

### `value`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** The value to find.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Property key or function.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** Use the locale the array was sorted with.

### `numeric`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, number-like strings compare as numbers.

## Examples

```ts
binarySearch({ array: [1, 2, 2, 3], value: 2 });
// 1
```

## Edge cases

The array is assumed sorted ascending, with nullish keys, `NaN`, and invalid dates last. `NaN` matches `NaN`. A function `by` is called with the item, index `0`, and a one-element array.

The search is a bisect-left followed by an equality check. A missing value returns `undefined`. Duplicate matches prefer the leftmost index.

A missing value returns `undefined`. A non-array `array` also returns `undefined`. `null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `undefined`. An invalid `by`, `numeric`, or `locale` throws before `array` is checked. An empty array returns `undefined`. Holes are read as `undefined`. The direction is ascending and `nulls` is `"last"`. Throws `TypeError` when `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type. Throws `RangeError` when `locale` is not a valid BCP 47 tag.
