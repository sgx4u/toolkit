# `createWindows`

Copies fixed windows starting at `0`, `step`, `2 * step`, and so on.

## Import

```ts
import { createWindows, type CreateWindowsArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function createWindows<Item>(
    createWindowsArguments: CreateWindowsArgumentsType<Item>,
): Item[][] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items the windows are copied from.

### `size`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Length of a full window. Must be a positive finite integer.

### `step`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** Distance between window starts. Must be a positive finite integer.

### `partial`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** When `false`, a short trailing window is dropped.

## Examples

```ts
createWindows({ array: [1, 2, 3, 4], size: 3, step: 2 });
// [[1, 2, 3], [3, 4]]
```

## Edge cases

Copies windows that start at `0`, `step`, `2 * step`, and so on. `step` defaults to `1` when omitted; an explicit `null` throws `TypeError`. `partial` defaults to `true`, so a window that runs into the end of the array is kept. Set `partial` to `false` to drop a window shorter than `size`.

A non-object returns `undefined`. A non-array `array` returns `undefined` when `size` and `step` are valid. `size`, `step`, and `partial` are checked before `array`. `0`, a fraction, and a non-number throw. An empty array returns `[]`. A window that would be the whole array is still a new array. Holes are copied as `undefined`. The input is not mutated. Throws `TypeError` when `size` or `step` is not a number, or when `partial` is present and is not a boolean. Throws `RangeError` when `size` or `step` is not a positive finite integer. Each window copies its items, so with `partial` the result holds about `length * min(size, length)` items. When the windows would hold more than 10,000,000 items in all, the function throws `RangeError` before building any.
