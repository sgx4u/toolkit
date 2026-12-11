# `getLongestCommonSuffix`

Returns the shared trailing items, in forward order.

## Import

```ts
import { getLongestCommonSuffix } from "@sgx4u/array";
```

## Signature

```ts
function getLongestCommonSuffix<Item>(
    getLongestCommonSuffixArguments: GetLongestCommonSuffixArgumentsType<Item>,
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
getLongestCommonSuffix({ first: [1, 2, 3], second: [9, 2, 3] });
// [2, 3]
```

## Edge cases

Result items come from `first`.

When either side is not an array, the result is `undefined`. When the last items differ, or either side is empty, the result is `[]`. When `equals` is not a function, the function throws `TypeError` before the arrays are checked.

The result is a new array. The inputs are not mutated.
