# `isNonEmptyArray`

Reports whether `value` is an array with at least one item.

## Import

```ts
import { isNonEmptyArray } from "@sgx4u/array";
```

## Signature

```ts
function isNonEmptyArray(value: unknown): value is NonEmptyArrayType<unknown>;
```

`NonEmptyArrayType<Item>` is `[Item, ...Item[]]`.

## Parameters

### `value`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** Any value. Only a real array of length `1` or more matches.

## Examples

```ts
isNonEmptyArray([1]);
// true
isNonEmptyArray([]);
// false

const value: unknown = ["first"];
if (isNonEmptyArray(value)) {
    value[0];
    // "first"
}
```

## Edge cases

Reports whether a value is a real array with at least one item. A `true` result narrows the value to `NonEmptyArrayType<unknown>`. A hole still counts: length `1` is non-empty even when that position reads as `undefined`. The value is not mutated, and bad input does not throw.

For `[1]` or `[1, 2]`, the result is `true`. For `[]`, the result is `false`. An array of length `1` whose only position is a hole returns `true`. For `null`, `{}`, or `"text"`, the result is `false`. For `new Uint8Array([1])` or `new Set([1])`, the result is `false`. For a generator, the result is `false`.

Bad input does not throw. An error thrown by a getter or proxy on the value propagates.
