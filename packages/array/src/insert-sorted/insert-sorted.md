# `insertSorted`

Copies `array` and inserts `value` at the bisect-left index.

## Import

```ts
import { insertSorted, type InsertSortedArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function insertSorted<Item>(
    insertSortedArguments: InsertSortedArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** A sorted array.

### `value`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** The value to insert.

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
insertSorted({ array: [1, 3, 5], value: 4 });
// [1, 3, 4, 5]
```

## Edge cases

A function `by` is called with the item, index `0`, and a one-element array.

Equal values are inserted before the existing matches. The array is assumed sorted ascending, with nullish keys, `NaN`, and invalid dates last. The input is not mutated.

A non-array returns `undefined`. `null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `undefined`. An invalid `by`, `numeric`, or `locale` throws before `array` is checked. An empty array returns a new one-item array. The result is never the input reference. Holes are read as `undefined`. The direction is ascending and `nulls` is `"last"`. Throws `TypeError` when `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type. Throws `RangeError` when `locale` is not a valid BCP 47 tag.
