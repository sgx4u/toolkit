# `repeatArray`

Concatenates `count` shallow copies of an array.

## Import

```ts
import { repeatArray } from "@sgx4u/array";
```

## Signature

```ts
function repeatArray<Item>(
    repeatArrayArguments: RepeatArrayArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Array to repeat.

### `count`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** How many shallow copies to concatenate. Must be a finite integer greater than or equal to `0`.

## Examples

```ts
repeatArray({ array: [1, 2], count: 3 });
// [1, 2, 1, 2, 1, 2]
repeatArray({ array: [1], count: 0 });
// []
repeatArray({ array: [1, 2], count: 1 });
// [1, 2]
```

## Edge cases

`count` of `0` returns `[]`. `count` of `1` returns a shallow copy, not the same array. A non-array `array` returns `undefined`.

Concatenates `count` shallow copies of an array and returns a new array. The input is not mutated.

`null`, a string, or another non-object returns `undefined`. A non-array `array` returns `undefined` when `count` is a valid integer. That includes `{}`, a typed array, a `Set`, and a generator passed as `array`. `{}` throws `TypeError` because `count` is missing. The check runs before `array` is read. A negative, fractional, or non-finite `count` throws `RangeError`, even when `array` is invalid. The whole result is built at once, so a result of more than 1,000,000 items throws `RangeError` before anything is built. A hole becomes `undefined`. Item references are preserved. The input is not mutated. The result is a new array.
