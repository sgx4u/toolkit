# `shuffleItems`

Returns a new array with the same items in a random order.

## Import

```ts
import { shuffleItems } from "@sgx4u/array";
```

## Signature

```ts
function shuffleItems<Item>(array: readonly Item[]): Item[];
function shuffleItems<Item>(
    shuffleItemsArguments: ShuffleItemsArgumentsType<Item>,
): Item[];
```

`ShuffleItemsArgumentsType` is `{ array, random?, seed? }`. A bare array is the same as `{ array }`.

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to reorder.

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
shuffleItems([1, 2, 3]);
shuffleItems({ array: [1, 2, 3], seed: 1 });
```

Two calls with the same array and the same seed return the same permutation.

## Edge cases

The shuffle is Fisher–Yates on a copy, so the input is left unchanged.

For `[]`, the result is `[]`. When the value, or its `array`, is not an array, the result is `undefined`. An invalid `seed`, or a `random` that is not a function, throws before the array is checked. A sparse hole is `undefined` in the result. When `seed` is not a number, the function throws `TypeError`. When `seed` is a number that is not finite, the function throws `RangeError`. When `random` is not a function, the function throws `TypeError`. When `random` returns a value outside `[0, 1)`, `NaN` included, the function throws `RangeError`.

The result is a new array. A frozen input is not mutated.
