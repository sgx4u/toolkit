# `compact`

Returns a new array without the usual empty values.

## Import

```ts
import { compact, type FalsyType } from "@sgx4u/array";
```

## Signature

```ts
function compact<Item>(
    array: readonly Item[],
): Array<Exclude<Item, FalsyType>> | undefined;
```

`FalsyType` is `false | 0 | 0n | "" | null | undefined`.

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`.

## Examples

```ts
compact([0, 1, false, "", "a", null, Number.NaN, 0n]);
// [1, "a"]
compact([true, " ", 1n, {}]);
// [true, " ", 1n, {}]
```

## Edge cases

`NaN` is removed at runtime. It is not part of `FalsyType`, because a `number` type includes `NaN`.

Returns a new array without `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, and `NaN`. `-0` is removed because `-0 === 0`. A hole is `undefined` and is removed. `true`, non-zero numbers, non-empty strings, bigints other than `0n`, and objects are kept. The input is not mutated. A non-array returns `undefined`.

For `[]`, the result is a new `[]`. For `[0]`, `[-0]`, `[0n]`, `[""]`, `[false]`, or `[null]`, the result is a new `[]`. For `[Number.NaN]`, the result is a new `[]`. A hole is removed. `" "`, `1`, `-1`, `1n`, `{}`, and `[]` are kept. For `null`, `{}`, or `"text"`, the result is `undefined`. For `new Uint8Array([1])`, `new Set([1])`, or a generator, the result is `undefined`.

The result is a new array. The input is not mutated.
