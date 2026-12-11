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

Result items come from `first`. A shared prefix and a shared suffix are always part of the result, so the work grows only with the part in between. The middle is matched with Myers' algorithm: the work grows with the length of the inputs times the number of edits, and memory with their length, so two long arrays that differ in a few places are fast. Arrays that differ almost everywhere are the slow case. Under the default comparison, arrays with nothing in common at all are found first and return at once, but with a custom `equals`, or when a few items are shared, two 20,000-item arrays that differ almost everywhere take a few seconds. When several subsequences have the same length, which one is returned is fixed for the same inputs.

When either side is not an array, the result is `undefined`. When nothing in common, or either side is empty, the result is `[]`. When `equals` is not a function, the function throws `TypeError`.

The result is a new array. The inputs are not mutated.
