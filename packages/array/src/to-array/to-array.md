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

Copies an array, a typed array, a string, another iterable, or an array-like object into a new dense array. Strings become characters. A `Set` and a generator are copied. Holes become `undefined`. `null`, `undefined`, functions, and plain objects that are not array-like return `undefined`. An array-like object that is not iterable, such as `{ length: 3 }`, whose `length` is above 1,000,000 also returns `undefined`: its length is only a number, so it may not allocate more than that. Arrays, typed arrays, strings and other iterables have no such limit. The input is not mutated.

For `[]`, the result is a new `[]`. In a sparse array, holes become `undefined`. For `""`, the result is `[]`. For `"text"`, the result is one string per character. For `new Uint8Array([1])`, the result is `[1]`. For `new Set([1])` or a generator, the result is the yielded values. For `{ length: 3, 0: "a", 2: "c" }`, the result is `["a", undefined, "c"]`. For `null`, `undefined`, or `{}`, the result is `undefined`. For a function or a `DataView`, the result is `undefined`.

The result is never the input array.
