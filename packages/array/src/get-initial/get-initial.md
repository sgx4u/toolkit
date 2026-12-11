# `getInitial`

Returns every item except the last.

## Import

```ts
import { getInitial } from "@sgx4u/array";
```

## Signature

```ts
function getInitial<Item>(array: readonly Item[]): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`.

## Examples

```ts
getInitial([1, 2, 3]);
// [1, 2]
getInitial([1]);
// []
getInitial([]);
// []
getInitial("text");
// undefined
```

## Edge cases

Returns every item except the last, in a new dense array. An empty array and a one-item array return a new empty array. A non-array returns `undefined`. Holes become `undefined`. The input is not mutated.

For `[]` or `[1]`, the result is a new `[]`. For `[1, 2, 3]`, the result is `[1, 2]`, a new array. In a sparse array, holes become `undefined`. For `null`, `{}`, or `"text"`, the result is `undefined`. For `new Uint8Array([1])`, `new Set([1])`, or a generator, the result is `undefined`.

The result is never the input array. Object items are copied by reference.
