# `isTypedArray`

Reports whether `value` is a typed array.

## Import

```ts
import { isTypedArray } from "@sgx4u/array";
```

## Signature

```ts
function isTypedArray(value: unknown): boolean;
```

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** Any value. `Uint8Array`, `Int32Array`, and the other typed arrays match.

## Examples

```ts
isTypedArray(new Uint8Array([1]));
// true
isTypedArray(new Int32Array([1]));
// true
isTypedArray(new DataView(new ArrayBuffer(8)));
// false
isTypedArray([1]);
// false
```

## Edge cases

Reports whether a value is a typed array. `DataView` is an `ArrayBuffer` view and is not a typed array. Ordinary arrays are not typed arrays. The value is not mutated, and bad input does not throw.

For `Uint8Array`, `Int32Array`, or `Float64Array`, the result is `true`. For `new DataView(new ArrayBuffer(8))`, the result is `false`. For `[]` or `[1]`, the result is `false`. For `null`, `{}`, or `"text"`, the result is `false`. For `new Set([1])` or a generator, the result is `false`.

Bad input does not throw, and the value is only read. An error thrown by a getter or proxy on the value propagates.
