# `getUnion`

Keeps the first-seen item from every array.

## Import

```ts
import { getUnion, type GetUnionArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getUnion<Item>(
    arrays: readonly (readonly Item[])[],
): Item[] | undefined;
function getUnion<Item>(
    getUnionArguments: GetUnionArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `arrays`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** Arrays to combine, from left to right. A bare list of arrays is the same as `{ arrays }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** Items are compared with `equals`.
- **Meaning:** When set, uniqueness uses this key. `equals` is ignored.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Used only when `by` is omitted.

## Examples

```ts
getUnion({
    arrays: [
        [1, 2],
        [2, 3],
    ],
});
// [1, 2, 3]
```

A bare list of arrays is the same as `{ arrays }`:

```ts
getUnion([
    [1, 2],
    [2, 3],
]);
// [1, 2, 3]
```

## Edge cases

One membership is shared, so a later array cannot add a value an earlier array already had. `by`, when set, wins over `equals`: the key is compared with SameValueZero, and the stored value is the original item. An empty list returns `[]`.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `undefined`. A list that is not an array, or a slot that is not an array, returns `undefined`. An invalid `by` throws `TypeError`. When `by` is omitted, a non-function `equals` throws `TypeError`. `NaN` matches `NaN`, and `-0` matches `0`, unless a custom `equals` says otherwise. One array returns its unique items. The inputs are not mutated.
