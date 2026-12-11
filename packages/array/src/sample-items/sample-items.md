# `sampleItems`

Returns `count` distinct items in random order, without replacement.

## Import

```ts
import { sampleItems } from "@sgx4u/array";
```

## Signature

```ts
function sampleItems<Item>(
    sampleItemsArguments: SampleItemsArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to draw from.

### `count`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** How many distinct items to return.

### `random`

- **Type:** `() => number`
- **Required:** no
- **Default:** `Math.random`
- **Meaning:** Optional function that returns a number in `[0, 1)`. Ignored when `seed` is finite. Defaults to `Math.random`.

### `seed`

- **Type:** `number`
- **Required:** no
- **Default:** No seed. `random` supplies the numbers.
- **Meaning:** Optional finite number. A finite seed selects a deterministic generator.

## Examples

```ts
sampleItems({ array: [1, 2, 3, 4], count: 2, seed: 1 });
sampleItems({ array: [1, 2, 3], count: 0 });
// []
```

## Edge cases

The draw is a partial Fisher–Yates shuffle. Each index in the prefix of length `count` is swapped with a random index from that position through the end, and the prefix is returned.

When `count` is `0`, the result is `[]`. When `array` is not an array, the result is `undefined`. An invalid `count` or `seed`, or a `random` that is not a function, throws before the array is checked. For `count` greater than the array length, the function throws `RangeError`: `sampleItems: expected "count" to be less than or equal to the array length ${length}, but received ${count}.`. When `count` is negative, fractional, or not finite, the function throws `RangeError`. When `count` is not a number, the function throws `TypeError`. When `seed` is not a number, the function throws `TypeError`. When `seed` is a number that is not finite, the function throws `RangeError`. When `random` is not a function, the function throws `TypeError`. When `random` returns a value outside `[0, 1)`, `NaN` included, the function throws `RangeError`. A sparse hole is `undefined` and can be drawn.

The result is a new array. The input is not mutated.
