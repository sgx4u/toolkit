# `getIntersection`

Keeps items from the first array that appear in every later array.

## Import

```ts
import {
    getIntersection,
    type GetIntersectionArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function getIntersection<Item>(
    getIntersectionArguments: GetIntersectionArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `arrays`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** The first array supplies the result.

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
getIntersection({
    arrays: [
        [1, 2, 2],
        [2, 3],
        [2, 4],
    ],
});
// [2]
```

## Edge cases

The result is unique and stays in first-seen order. One array returns that array's unique items. An empty list returns `[]`, not `undefined`. `by` wins over `equals`. The stored item comes from the first array.

A non-array `arrays` value, or a slot that is not an array, returns `undefined`. `[]` returns `[]`. `[[1, 1, 2]]` returns `[1, 2]`. An invalid `by`, or an invalid `equals` when `by` is omitted, throws `TypeError` before the list is checked. `NaN` matches `NaN`, and `-0` matches `0`. The inputs are not mutated.
