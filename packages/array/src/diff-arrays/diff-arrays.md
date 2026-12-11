# `diffArrays`

Returns the multiset difference of two arrays.

## Import

```ts
import { diffArrays } from "@sgx4u/array";
```

## Signature

```ts
function diffArrays<Item>(
    diffArraysArguments: DiffArraysArgumentsType<Item>,
): ArrayMultisetDiffType<Item> | undefined;
```

`ArrayMultisetDiffType` is `{ added, removed }`.

## Parameters

### `first`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The previous array.

### `second`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The next array.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Optional comparer. Defaults to SameValueZero.

## Examples

```ts
diffArrays({ first: [1, 1, 2], second: [1, 3] });
// { removed: [1, 2], added: [3] }
```

## Edge cases

`removed` holds items of `first` that were not matched in `second`. `added` holds items of `second` that were not matched in `first`. Both lists keep appearance order. Under the default equality the diff runs in linear time through a `Map`. A custom `equals` compares each item of `first` with the unmatched items of `second`, so its work grows with the product of the lengths.

One match consumes one occurrence.

When either side is not an array, the result is `undefined`. When both sides are empty, the result is `{ added: [], removed: [] }`. `NaN` matches `NaN`. When `equals` is not a function, the function throws `TypeError` before the arrays are checked. A sparse hole is `undefined`.

`added` and `removed` are new arrays. The inputs are not mutated.
