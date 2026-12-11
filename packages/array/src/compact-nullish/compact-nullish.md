# `compactNullish`

Returns a new array without `null` and `undefined`.

## Import

```ts
import { compactNullish } from "@sgx4u/array";
```

## Signature

```ts
function compactNullish<Item>(
    array: readonly Item[],
): Array<NonNullable<Item>> | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`.

## Examples

```ts
compactNullish([0, false, "", null, undefined, 1]);
// [0, false, "", 1]
compactNullish([Number.NaN]);
// [NaN]
```

## Edge cases

`0`, `false`, `""`, and `NaN` are kept. A hole is `undefined` and is removed. The input is not mutated. A non-array returns `undefined`.

For `[]`, the result is a new `[]`. For `[null]` or `[undefined]`, the result is a new `[]`. A hole is removed. `0`, `false`, `""`, and `NaN` are kept. For `null`, `{}`, or `"text"`, the result is `undefined`. For `new Uint8Array([1])`, `new Set([1])`, or a generator, the result is `undefined`.

The result is a new array. The input is not mutated.
