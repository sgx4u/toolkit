# `sampleWeighted`

Draws items with probability proportional to their weight.

## Import

```ts
import { sampleWeighted } from "@sgx4u/array";
```

## Signature

```ts
function sampleWeighted<Item>(
    sampleWeightedArguments: SampleWeightedArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to draw from.

### `weight`

- **Type:** `IterateeType<Item, number>`
- **Required:** yes
- **Default:**
- **Meaning:** A property key or a function. It must return a finite number greater than or equal to 0.

### `count`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** How many items to draw. Defaults to `1`.

### `replacement`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, drawn items keep their weight. Defaults to `false`.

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
sampleWeighted({
    array: ["a", "b"],
    weight: (item) => (item === "a" ? 1 : 3),
    seed: 1,
});
// ["a"] or ["b"], as a one-item array

sampleWeighted({
    array: ["a", "b"],
    weight: () => 0,
});
// undefined

sampleWeighted({
    array: ["a", "b"],
    weight: () => 1,
    count: 0,
});
// []
```

## Edge cases

Without replacement, the function picks an item proportional to the current weights and then sets that item's weight to 0. With replacement, the weights stay, and a `count` above 1,000,000 throws `RangeError` before any draw.

Draws items with probability proportional to a weight. The result is a new array of `count` items.

When every weight is 0, or the array is empty, and `count` is not 0, the result is `undefined`. When `count` is `0`, the result is `[]`, including when every weight is 0. When `array` is not an array, the result is `undefined`. An invalid `weight`, `count`, `replacement`, or `seed`, or a `random` that is not a function, throws before the array is checked. When a weight is not finite or is negative, the function throws `RangeError`: `sampleWeighted: expected "weight" to return a finite number greater than or equal to 0, but received ...`. When `weight` is not a property key or a function, the function throws `TypeError`. When `replacement` is false and `count` exceeds the number of positive weights, the function throws `RangeError`. When `count` is not a finite integer greater than or equal to 0, the function throws `TypeError` or `RangeError`. When `replacement` is not a boolean, the function throws `TypeError`. When `seed` is not a number, the function throws `TypeError`. When `seed` is a number that is not finite, the function throws `RangeError`. When `random` is not a function, or returns a value outside `[0, 1)`, `NaN` included, the function throws `TypeError` or `RangeError`.

A weight of 0 is never drawn. The input array is not mutated. The result is a new array.
