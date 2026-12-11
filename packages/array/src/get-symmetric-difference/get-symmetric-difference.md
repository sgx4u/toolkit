# `getSymmetricDifference`

Keeps items that occur in an odd number of input arrays.

## Import

```ts
import {
    getSymmetricDifference,
    type GetSymmetricDifferenceArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function getSymmetricDifference<Item>(
    arrays: readonly (readonly Item[])[],
): Item[] | undefined;
function getSymmetricDifference<Item>(
    getSymmetricDifferenceArguments: GetSymmetricDifferenceArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `arrays`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** Arrays whose presence is counted once per array. A bare list of arrays is the same as `{ arrays }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** Items are compared with `equals`.
- **Meaning:** When set, presence uses SameValueZero on this key.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Used only when `by` is omitted.

## Examples

```ts
getSymmetricDifference({
    arrays: [
        [1, 2, 2],
        [2, 3],
    ],
});
// [1, 3]
```

A bare list of arrays is the same as `{ arrays }`:

```ts
getSymmetricDifference([
    [1, 2],
    [2, 3],
]);
// [1, 3]
```

## Edge cases

Keeps items that occur in an odd number of the input arrays. Each array contributes at most one to the count, so duplicates inside one array do not change the result. Order is first-seen across the arrays from left to right. Two arrays are the usual symmetric difference. `by` wins over `equals`. The stored value is the first item that produced the key.

An empty list returns `[]`. A non-array list, or a slot that is not an array, returns `undefined`. Three copies of `[1]` return `[1]` because three is odd. `[1]` and `[1]` return `[]`. An invalid `by`, or an invalid `equals` when `by` is omitted, throws `TypeError`. `NaN` matches `NaN`, and `-0` matches `0`. The inputs are not mutated.
