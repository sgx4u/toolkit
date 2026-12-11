# `getTail`

Returns every item except the first.

## Import

```ts
import { getTail } from "@sgx4u/array";
```

## Signature

```ts
function getTail<Item>(array: readonly Item[]): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`.

## Examples

```ts
getTail([1, 2, 3]);
// [2, 3]
getTail([1]);
// []
getTail([]);
// []
getTail(null);
// undefined
```

## Edge cases

Returns every item except the first, in a new dense array. An empty array and a one-item array return a new empty array. A non-array returns `undefined`. Holes become `undefined`. The input is not mutated.

For `[]` or `[1]`, the result is a new `[]`. For `[1, 2, 3]`, the result is `[2, 3]`, a new array. In a sparse array, holes become `undefined`. For `null`, `{}`, or `"text"`, the result is `undefined`. For `new Uint8Array([1])`, `new Set([1])`, or a generator, the result is `undefined`.

The result is never the input array.
