# `getAt`

Returns the item at `index`.

## Import

```ts
import { getAt, type GetAtArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getAt<Item>(
    getAtArguments: GetAtArgumentsType<Item>,
): Item | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to read. A non-array returns `undefined`.

### `index`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** The position. Negative indexes count from the end. Non-integers return `undefined`.

## Examples

```ts
getAt({ array: [1, 2, 3], index: 0 });
// 1
getAt({ array: [1, 2, 3], index: -1 });
// 3
getAt({ array: [1, 2, 3], index: 1.5 });
// undefined
getAt({ array: [1, 2, 3], index: 9 });
// undefined
```

## Edge cases

A negative index counts from the end, as `Array#at` does. A non-integer, or an index outside the array, returns `undefined` and does not throw. The result is the item itself, not a copy of the array. A hole is `undefined`. The array is not mutated.

For index `0` on `[1]`, the result is `1`. For index `-1`, the result is the last item. When the index is past either end, the result is `undefined`. For a non-integer index, the result is `undefined`. For an empty array, the result is `undefined`. For a hole, the result is `undefined`. For `null`, `{}`, or `"text"`, the result is `undefined`. For a typed array, a `Set`, or a generator, the result is `undefined`.

A missing `index` returns `undefined`. The function does not throw for a bad index.
