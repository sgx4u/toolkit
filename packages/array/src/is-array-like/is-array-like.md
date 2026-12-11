# `isArrayLike`

Reports whether `value` has an array-like length.

## Import

```ts
import { isArrayLike } from "@sgx4u/array";
```

## Signature

```ts
function isArrayLike(value: unknown): boolean;
```

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** Any value. Arrays, typed arrays, strings, and objects with a valid `length` are array-like.

## Examples

```ts
isArrayLike([1, 2]);
// true
isArrayLike("text");
// true
isArrayLike(new Uint8Array([1]));
// true
isArrayLike({ length: 2 });
// true

isArrayLike(null);
// false
isArrayLike({});
// false
isArrayLike(() => undefined);
// false
```

## Edge cases

Reports whether a value has an array-like length. An integer length from `0` through `2^53 - 1` qualifies. Strings are included. Functions and `null` are not. The value is not mutated, and bad input does not throw.

For `[]` or `[1]`, the result is `true`. For `""` or `"text"`, the result is `true`. For `new Uint8Array([1])`, the result is `true`. For `{ length: 0 }` or `{ length: 2 }`, the result is `true`. For `{ length: Number.MAX_SAFE_INTEGER }`, the result is `true`. For `{ length: -1 }` or `{ length: 1.5 }`, the result is `false`. For `{ length: Number.MAX_SAFE_INTEGER + 1 }`, the result is `false`. For `null`, `undefined`, or `{}`, the result is `false`. For a function, `new Set([1])`, or a generator, the result is `false`. For `new DataView(new ArrayBuffer(8))`, the result is `false`.

Bad input does not throw. An error thrown by a getter or proxy on the value propagates.
