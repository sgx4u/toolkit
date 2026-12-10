# `getLongestCommonSubsequence`

Returns one longest common subsequence.

## Import

```ts
import { getLongestCommonSubsequence } from "@sgx4u/array";
```

## Signature

```ts
function getLongestCommonSubsequence<Item>(
    getLongestCommonSubsequenceArguments: GetLongestCommonSubsequenceArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `first`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The first sequence. Result items come from here.

### `second`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The second sequence.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Optional comparer. Defaults to SameValueZero.

## Examples

```ts
getLongestCommonSubsequence({ first: [1, 2, 3, 4], second: [2, 4, 6] });
// [2, 4]
```

## Edge cases

Result items come from `first`. A shared prefix and a shared suffix are always part of the result, so the work grows only with the part in between. Between them, when several subsequences have the same length, earlier items of `first` are preferred.

When either side is not an array, the result is `undefined`. When nothing in common, or either side is empty, the result is `[]`. When `equals` is not a function, the function throws `TypeError`.

The result is a new array. The inputs are not mutated.
