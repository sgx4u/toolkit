# `sampleItem`

Returns one item chosen uniformly from the array.

## Import

```ts
import { sampleItem } from "@sgx4u/array";
```

## Signature

```ts
function sampleItem<Item>(array: readonly Item[]): Item | undefined;
function sampleItem<Item>(
    sampleItemArguments: SampleItemArgumentsType<Item>,
): Item | undefined;
```

`SampleItemArgumentsType` is `{ array, random?, seed? }`. A bare array is the same as `{ array }`.

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to draw from.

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
sampleItem([1, 2, 3]);
sampleItem({ array: [1, 2, 3], seed: 1 });
sampleItem([]);
// undefined
```

## Edge cases

For `[]`, the result is `undefined`. When the value is not an array, the result is `undefined`. An invalid `seed`, or a `random` that is not a function, throws before the array is checked. A one-item array returns that item. A sparse hole is `undefined` and can be drawn. When `seed` is not a number, the function throws `TypeError`. When `seed` is a number that is not finite, the function throws `RangeError`. When `random` is not a function, the function throws `TypeError`. When `random` returns a value outside `[0, 1)`, `NaN` included, the function throws `RangeError`.

The input array is not mutated.
