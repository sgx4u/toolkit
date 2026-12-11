# `createRange`

Builds a numeric range.

## Import

```ts
import { createRange } from "@sgx4u/array";
```

## Signature

```ts
function createRange(end: number): number[];
function createRange(createRangeArguments: CreateRangeArgumentsType): number[];
```

## Parameters

### `start`

- **Type:** `number`
- **Required:** no
- **Default:** `0`
- **Meaning:** First value.

### `end`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Exclusive end. `createRange(end)` starts at `0` and steps by `1`.

### `step`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** Distance between values. A negative step counts down. `0` throws.

### `inclusive`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Include `end` when it lands on a step. A value that is not a boolean throws.

## Examples

```ts
createRange(3);
// [0, 1, 2]
createRange({ start: 1, end: 4 });
// [1, 2, 3]
createRange({ start: 0, end: 3, inclusive: true });
// [0, 1, 2, 3]
createRange({ start: 5, end: 1, step: -1 });
// [5, 4, 3, 2]
createRange({ start: 0, end: 5, step: -1 });
// []
```

## Edge cases

Values are `start + index * step`, and the count of steps decides where the range stops, so float rounding in a value does not add or drop the end. When `(end - start) / step` is within a small tolerance of a whole number, the value at that index is `end`: `inclusive: true` keeps it and the default leaves it out. `createRange({ start: 0, end: 0.3, step: 0.1, inclusive: true })` is `[0, 0.1, 0.2, 0.3]`: the value that lands on `end` is `end` itself, not `0.30000000000000004`. The tolerance grows with the bounds over the step, so once the bounds are about 5e14 times the step, the count of steps rounds to the nearest whole number; an inclusive range then still ends at `end`, but its last step can be up to half a step shorter or longer than `step`. When `step` is smaller than the gap between neighbouring numbers near the bounds, about one ten-quadrillionth (1e-16) of their size, neighbouring values round to the same number, so values can repeat and an exclusive range can hold a value equal to `end`.

`createRange(3)` is `[0, 1, 2]`. The function never returns `undefined`. A bad argument throws.

A step whose sign points away from `end` returns `[]`. `createRange(-3)` is `[]`. `start === end` returns `[]`, or `[start]` when `inclusive` is true. `step` of `0` throws `RangeError`. A bound that is not a number throws `TypeError`. `null`, `{}`, and a string take this path. An `inclusive` that is present and is not a boolean throws `TypeError`. `NaN` or an infinity throws `RangeError`. A range longer than `1_000_000` values throws `RangeError`, for example `createRange: expected "end" to be small enough to build at most 1000000 values, not 1000001, but received 1000001.` The error names `step` when it is not `1` or `-1`, and otherwise the bound farther from zero, `start` or `end`, and gives the length the range would have. Fractional steps use index multiplication, so the error does not build up the way repeated addition does. Bounds further apart than the largest number still work when the count fits.
