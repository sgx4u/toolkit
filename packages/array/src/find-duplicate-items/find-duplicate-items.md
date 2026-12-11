# `findDuplicateItems`

Returns the first occurrence of each value that appears more than once.

## Import

```ts
import {
    findDuplicateItems,
    type FindDuplicateItemsArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function findDuplicateItems<Item>(array: readonly Item[]): Item[] | undefined;
function findDuplicateItems<Item>(
    findDuplicateItemsArguments: FindDuplicateItemsArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to scan from left to right. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** Items are compared with `equals`.
- **Meaning:** When set, duplicates use SameValueZero on this key.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero (`NaN` equals `NaN`, and `-0` equals `0`)
- **Meaning:** Used only when `by` is omitted.

## Examples

```ts
findDuplicateItems({ array: [1, 2, 1, 3, 2] });
// [1, 2]
```

## Edge cases

Returns the first occurrence of each value that appears more than once, in the order those first occurrences appear. `[1, 2, 1, 3, 2]` returns `[1, 2]`. `by` wins over `equals`. The stored value is the original item.

A non-array returns `undefined`. An empty array, or an array with no duplicates, returns `[]`. An invalid `by`, or an invalid `equals` when `by` is omitted, throws `TypeError` before `array` is checked. `NaN` matches `NaN`, and `-0` matches `0`. Holes are `undefined`. The input is not mutated. The result is a new array.
