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

Result items come from `first`. A shared prefix and a shared suffix are always part of the result, so the work grows only with the part in between. The middle is matched with Myers' algorithm: the work grows with the length of the inputs times the number of edits, and memory with their length, so two long arrays that differ in a few places are fast. Under the default comparison, items that appear in only one array are set aside first, because they cannot be in the result, so arrays that share few items are fast too. The slow case is many shared items in a very different order, such as one array shuffled: two shuffled 20,000-item arrays take a few seconds, and so do two 20,000-item arrays that differ almost everywhere under a custom `equals`. When several subsequences have the same length, which one is returned is fixed for the same inputs.

When either side is not an array, the result is `undefined`. When nothing in common, or either side is empty, the result is `[]`. When `equals` is not a function, the function throws `TypeError` before the arrays are checked.

The result is a new array. The inputs are not mutated.
