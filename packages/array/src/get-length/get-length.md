# `getLength`

Returns the length of an array, a typed array, or an array-like value.

## Import

```ts
import { getLength } from "@sgx4u/array";
```

## Signature

```ts
function getLength(value: unknown): number | undefined;
```

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** An array, a typed array, a string, or an array-like object.

## Examples

```ts
getLength([1, 2]);
// 2
getLength("text");
// 4
getLength(new Uint8Array([1]));
// 1
getLength({ length: 2 });
// 2
getLength({});
// undefined
```

## Edge cases

Returns the length of a real array, a typed array, a string, or another array-like value. A valid length is an integer from `0` through `2^53 - 1`. Functions are excluded. Plain objects, `null`, and other values return `undefined`. The value is not mutated, and bad input does not throw.

For `[]` or `""`, the result is `0`. For `[1]`, the result is `1`, and for `"text"` it is `4`. For `new Uint8Array([1])`, the result is `1`. For `{ length: 2 }`, the result is `2`. For `{ length: 1.5 }` or `{ length: -1 }`, the result is `undefined`. For `null`, `{}`, or a function, the result is `undefined`. For `new Set([1])` or a generator, the result is `undefined`.

Bad input does not throw. An error thrown by a getter or proxy on the value propagates.
