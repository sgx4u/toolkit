# `splitAt`

Splits an array into the items before `index` and the items from `index` onward.

## Import

```ts
import { splitAt, type SplitAtArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function splitAt<Item>(
    splitAtArguments: SplitAtArgumentsType<Item>,
): [Item[], Item[]] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to split. A non-array returns `undefined`.

### `index`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Where the right side starts. Clamped into `0..length`.

## Examples

```ts
splitAt({ array: [1, 2, 3, 4], index: 2 });
// [[1, 2], [3, 4]]
splitAt({ array: [1, 2, 3, 4], index: -1 });
// [[1, 2, 3], [4]]
splitAt({ array: [1, 2, 3, 4], index: 4 });
// [[1, 2, 3, 4], []]
splitAt({ array: [1, 2, 3, 4], index: 1.9 });
// [[1], [2, 3, 4]]
```

## Edge cases

A negative index counts from the end. The index is clamped into `0..length`, so an index past either end does not throw. A finite non-integer is truncated toward zero before that clamp. An index equal to the length returns the dense copy and a new empty array. Both sides are new arrays. The input is not mutated. `index` is checked before `array`.

For `index` of `0`, the result is `[[], copy]`. When `index` equals the length, the result is `[copy, []]`. An `index` past either end is clamped, and nothing throws. For an empty array, the result is `[[], []]`. In a sparse array, holes become `undefined`. For `null`, `"text"`, or `{ index: 1 }`, the result is `undefined`. For a missing `index`, or a non-number, the function throws `TypeError`. For `NaN` or an infinity, the function throws `RangeError`.

`{}`, a typed array, a `Set`, and a generator throw because `index` is missing.

```text
splitAt: expected "index" to be a finite number, but received NaN.
```
