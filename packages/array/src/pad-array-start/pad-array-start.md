# `padArrayStart`

Pads the start of a copy until it reaches `length`.

## Import

```ts
import { padArrayStart } from "@sgx4u/array";
```

## Signature

```ts
function padArrayStart<Item>(
    padArrayStartArguments: PadArrayStartArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Source array.

### `length`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Length of the result. Must be a finite integer greater than or equal to 0.

### `value`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** Value repeated at the start. The same reference is stored in each pad slot.

## Examples

```ts
padArrayStart({ array: [1, 2], length: 4, value: 0 });
// [0, 0, 1, 2]
padArrayStart({ array: [1, 2, 3], length: 2, value: 0 });
// [1, 2, 3]
padArrayStart({ array: [], length: 2, value: 1 });
// [1, 1]
```

## Edge cases

Pads the start of a new array with `value` until the array reaches `length`. The input is not mutated. A source that is already at least `length` is copied unchanged.

When `array` is `null`, `{}`, a string, a typed array, a `Set`, or a generator, the result is `undefined`. An argument that is not an object, such as `null`, also returns `undefined`. `length` equal to the current length, or smaller, returns a shallow copy. `length` of `0` on an empty array returns a new `[]`. A present `length` that is negative, fractional, not finite, or above `2^32 - 1`, the longest array allowed, throws `RangeError`. A present `length` that is not a number throws `TypeError`. The check runs even when `array` is invalid. A `length` that would add more than 1,000,000 pad items throws `RangeError` before anything is built. A missing `length` throws `TypeError`, even when `array` is not an array. A frozen array is not mutated. The result is a new array. A hole becomes `undefined` after the padding.
