# `toArray`

Copies an array-like or iterable value into a new dense array.

## Import

```ts
import { toArray } from "@sgx4u/array";
```

## Signature

```ts
function toArray(value: unknown): unknown[] | undefined;
```

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** A real array, typed array, string, iterable, or array-like object.

## Examples

```ts
toArray([1, 2]);
// [1, 2]
toArray("text");
// ["t", "e", "x", "t"]
toArray(new Uint8Array([1]));
// [1]
toArray(new Set([1]));
// [1]
toArray({ length: 2, 0: "a", 1: "b" });
// ["a", "b"]
toArray(null);
// undefined
```

## Edge cases

Copies an array, a typed array, a string, another iterable, or an array-like object into a new dense array. Strings become characters. A `Set` and a generator are copied. Holes become `undefined`. `null`, `undefined`, functions, and plain objects that are not array-like return `undefined`. An array-like object whose `length` is above `2^32 - 1`, the longest array allowed, also returns `undefined`. The input is not mutated.

When `[]`, the result is a new `[]`. When a sparse array, the result is holes become `undefined`. When `""`, the result is `[]`. When `"text"`, the result is one string per character. When `new Uint8Array([1])`, the result is `[1]`. When `new Set([1])`, a generator, the result is the yielded values. When `{ length: 3, 0: "a", 2: "c" }`, the result is `["a", undefined, "c"]`. When `null`, `undefined`, `{}`, the result is `undefined`. When a function, a `DataView`, the result is `undefined`.

The result is never the input array.
