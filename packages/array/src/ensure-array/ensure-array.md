# `ensureArray`

Returns `value` as an array.

## Import

```ts
import { ensureArray } from "@sgx4u/array";
```

## Signature

```ts
function ensureArray<Item>(
    value: Item | readonly Item[] | null | undefined,
): Item[];
```

## Parameters

### `value`

- **Type:** `Item | readonly Item[] | null | undefined`
- **Required:** yes
- **Default:**
- **Meaning:** An item, an array of items, or a missing value.

## Examples

```ts
ensureArray(null);
// []
ensureArray([1, 2]);
// [1, 2], a new array
ensureArray("text");
// ["text"]
ensureArray(new Uint8Array([1, 2]));
// [that Uint8Array]
```

## Edge cases

Returns `value` as a new array. `null` and `undefined` become `[]`. A real array is copied, and holes become `undefined`. Every other value becomes a one-element array. A string stays one string. A typed array stays one typed array. The function does not throw and does not return `undefined`.

For `null` or `undefined`, the result is a new `[]`. For `[]` or `[1, 2]`, the result is a new dense copy. In a sparse array, holes become `undefined`. For `"text"`, `0`, or `false`, the result is a one-element array. For a typed array, a `Set`, a generator, or `{}`, the result is a one-element array of that value. For an empty input array, the result is a new `[]`, not the same reference.

The input array is not mutated. The copy is shallow.
