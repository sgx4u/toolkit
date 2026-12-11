# `getLongestCommonPrefix`

Returns the shared leading items.

## Import

```ts
import { getLongestCommonPrefix } from "@sgx4u/array";
```

## Signature

```ts
function getLongestCommonPrefix<Item>(
    getLongestCommonPrefixArguments: GetLongestCommonPrefixArgumentsType<Item>,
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
getLongestCommonPrefix({ first: [1, 2, 3], second: [1, 2, 9] });
// [1, 2]
```

## Edge cases

Result items come from `first`.

When either side is not an array, the result is `undefined`. When the first items differ, or either side is empty, the result is `[]`. When `equals` is not a function, the function throws `TypeError` before the arrays are checked.

The result is a new array. The inputs are not mutated.
