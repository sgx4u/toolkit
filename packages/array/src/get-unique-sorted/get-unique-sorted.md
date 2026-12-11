# `getUniqueSorted`

Drops adjacent duplicates from an array that is already sorted.

## Import

```ts
import {
    getUniqueSorted,
    type GetUniqueSortedArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function getUniqueSorted<Item>(array: readonly Item[]): Item[] | undefined;
function getUniqueSorted<Item>(
    getUniqueSortedArguments: GetUniqueSortedArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** An array already sorted by the same key. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional. Omit it to compare the items themselves.

## Examples

```ts
getUniqueSorted({ array: [1, 1, 2, 2, 3, 1] });
// [1, 2, 3, 1]
```

## Edge cases

Comparison is SameValueZero on the key, or on the item when `by` is omitted. `NaN` matches `NaN`, and `-0` matches `0`.

This is one pass. It is not a full unique: a later repeat that is not next to its twin is kept. `[1, 1, 2, 2, 3, 1]` returns `[1, 2, 3, 1]`.

A non-array returns `undefined`. `null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `undefined`. A present `by` that is not an iteratee throws `TypeError` before `array` is checked. An omitted `by` does not throw. An empty array returns a new `[]`. The result is never the input reference. Holes are read as `undefined`. The input is not mutated.
