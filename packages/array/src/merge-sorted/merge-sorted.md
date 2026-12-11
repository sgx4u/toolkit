# `mergeSorted`

Merges two sorted arrays into a new sorted array.

## Import

```ts
import { mergeSorted, type MergeSortedArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function mergeSorted<Item>(
    mergeSortedArguments: MergeSortedArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `first`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The first sorted array. On a tie, its item is taken first.

### `second`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The second sorted array.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Property key or function.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** Use the locale both arrays were sorted with.

### `numeric`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, number-like strings compare as numbers.

## Examples

```ts
mergeSorted({ first: [1, 3], second: [2, 3, 4] });
// [1, 2, 3, 3, 4]
```

## Edge cases

A function `by` is called with the item, index `0`, and a one-element array.

Both inputs are assumed sorted ascending, with nullish keys, `NaN`, and invalid dates last. When the keys compare equal, the item from `first` is taken, so ties keep `first` ahead of `second`. Either side not being an array returns `undefined`.

A non-object returns `undefined`. Either side not being an array returns `undefined`. An invalid `by`, `numeric`, or `locale` throws before the arrays are checked. An empty side returns a copy of the other side, not the same reference. Holes are read as `undefined`. The inputs are not mutated. Throws `TypeError` when `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type. Throws `RangeError` when `locale` is not a valid BCP 47 tag.
