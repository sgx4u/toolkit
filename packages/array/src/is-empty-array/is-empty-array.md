# `isEmptyArray`

Reports whether `value` is an array with no items.

## Import

```ts
import { isEmptyArray } from "@sgx4u/array";
```

## Signature

```ts
function isEmptyArray(value: unknown): boolean;
```

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** Any value. Only a real array of length `0` is empty.

## Examples

```ts
isEmptyArray([]);
// true
isEmptyArray([1]);
// false
isEmptyArray(new Uint8Array());
// false
isEmptyArray("");
// false
```

## Edge cases

Reports whether a value is a real array with length `0`. A typed array, a string, and an array-like object return `false`, even when their length is `0`. The value is not mutated, and bad input does not throw.

For `[]`, the result is `true`. For `[1]` or `[1, 2]`, the result is `false`. An array whose only position is a hole returns `false`, because its length is still `1`. For `null`, `{}`, `"text"`, or `""`, the result is `false`. For `new Uint8Array()` or `new Set([1])`, the result is `false`. For a generator, the result is `false`. For an empty array subclass, the result is `true`.

Bad input does not throw. An error thrown by a getter or proxy on the value propagates.
