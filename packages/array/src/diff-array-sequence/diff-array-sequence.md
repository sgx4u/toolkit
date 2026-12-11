# `diffArraySequence`

Returns a sequence patch that turns `first` into `second`.

## Import

```ts
import { diffArraySequence } from "@sgx4u/array";
```

## Signature

```ts
function diffArraySequence<Item>(
    diffArraySequenceArguments: DiffArraySequenceArgumentsType<Item>,
): ArrayPatchType<Item>[] | undefined;
```

`ArrayPatchType` is `{ type: "keep" | "insert" | "remove"; items: Item[] }`.

## Parameters

### `first`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The previous sequence.

### `second`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The next sequence.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Optional comparer. Defaults to SameValueZero.

## Examples

```ts
diffArraySequence({ first: [1, 2, 3], second: [1, 3, 4] });
// keep [1], remove [2], keep [3], insert [4]
```

## Edge cases

The runs are `keep`, `insert`, and `remove`, built from a longest common subsequence found as in `getLongestCommonSubsequence`, with Myers' algorithm, so the work grows with the input length times the number of edits. Under the default comparison, items that appear in only one array are set aside first, so arrays that share few items return at once. In each changed stretch the removals come before the insertions. Items in a keep run come from `second`.

When either side is not an array, the result is `undefined`. When both sides are empty, the result is `[]`. When `equals` is not a function, the function throws `TypeError` before the arrays are checked.

The patch is a new array. The inputs are not mutated. Apply the patch with `applyArrayPatch`, and pass it the same `equals` when you passed one here.
