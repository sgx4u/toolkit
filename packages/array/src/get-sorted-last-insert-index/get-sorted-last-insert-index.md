# `getSortedLastInsertIndex`

Returns the index after the last item that is less than or equal to `value`.

## Import

```ts
import {
    getSortedLastInsertIndex,
    type GetSortedLastInsertIndexArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function getSortedLastInsertIndex<Item>(
    getSortedLastInsertIndexArguments: GetSortedLastInsertIndexArgumentsType<Item>,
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
- **Meaning:** The value to place.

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
getSortedLastInsertIndex({ array: [1, 2, 2, 3], value: 2 });
// 3
```

## Edge cases

A function `by` is called with the item, index `0`, and a one-element array.

Returns the first index whose item is strictly greater than `value`. This is the bisect-right point, so equal values land after the existing run. The array is assumed sorted ascending, with nullish keys, `NaN`, and invalid dates last.

A non-array returns `undefined`. `null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `undefined`. An invalid `by`, `numeric`, or `locale` throws before `array` is checked. An empty array returns `0`. Holes are read as `undefined`. The direction is ascending and `nulls` is `"last"`. Throws `TypeError` when `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type. Throws `RangeError` when `locale` is not a valid BCP 47 tag.
