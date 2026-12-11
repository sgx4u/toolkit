# `sliceArray`

Returns a dense copy of an array slice.

## Import

```ts
import { sliceArray, type SliceArrayArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function sliceArray<Item>(array: readonly Item[]): Item[] | undefined;
function sliceArray<Item>(
    sliceArrayArguments: SliceArrayArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`. A bare array is the same as `{ array }`.

### `start`

- **Type:** `number`
- **Required:** no
- **Default:** `0`
- **Meaning:** First index to keep. A negative index counts from the end.

### `end`

- **Type:** `number`
- **Required:** no
- **Default:** The array length.
- **Meaning:** Index at which to stop, exclusive.

## Examples

```ts
sliceArray({ array: [0, 1, 2, 3, 4], start: 1, end: 3 });
// [1, 2]
sliceArray({ array: [0, 1, 2, 3, 4], start: -2 });
// [3, 4]
sliceArray({ array: [0, 1, 2, 3, 4], start: 1.9, end: 4.2 });
// [1, 2, 3]
```

## Edge cases

Indexes follow `Array#slice`: a negative index counts from the end and is clamped, and a finite non-integer is truncated toward zero. Omitted `start` is `0`. Omitted `end` is the array length. The slice is taken from a dense copy, so a hole becomes `undefined`. The input is not mutated. When `start` or `end` is present, it is checked before `array`.

When `start` and `end` are omitted, the result is a new dense copy. When `start` is past the end, the result is a new `[]`. A negative index before the start is clamped. For an empty array, the result is a new `[]`. In a sparse array, holes become `undefined`. For `null`, `{}`, `"text"`, a typed array, a `Set`, or a generator, the result is `undefined`. For `NaN` or an infinity, the function throws `RangeError`. For a non-number bound, the function throws `TypeError`.

A bad bound throws even when `array` is not an array.

```text
sliceArray: expected "end" to be a finite number, but received Infinity.
```
