# `findDuplicateIndexes`

Returns every index of each value that appears more than once.

## Import

```ts
import {
    findDuplicateIndexes,
    type FindDuplicateIndexesArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function findDuplicateIndexes<Item>(
    array: readonly Item[],
): number[] | undefined;
function findDuplicateIndexes<Item>(
    findDuplicateIndexesArguments: FindDuplicateIndexesArgumentsType<Item>,
): number[] | undefined;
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
findDuplicateIndexes({ array: [1, 2, 1, 3, 2] });
// [0, 1, 2, 4]
```

## Edge cases

Returns every index of each value that appears more than once, including the first index. The indexes are ascending. `[1, 2, 1, 3, 2]` returns `[0, 1, 2, 4]`. `by` wins over `equals`.

A non-array returns `undefined`. An empty array, or an array with no duplicates, returns `[]`. An invalid `by`, or an invalid `equals` when `by` is omitted, throws `TypeError`. `NaN` matches `NaN`, and `-0` matches `0`. A repeated hole contributes its index. The input is not mutated. The result is a new array.
