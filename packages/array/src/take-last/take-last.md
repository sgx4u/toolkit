# `takeLast`

Returns the last `count` items, or fewer when the array is shorter.

## Import

```ts
import { takeLast, type TakeLastArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function takeLast<Item>(
    takeLastArguments: TakeLastArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`.

### `count`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** How many trailing items to keep. A finite integer greater than or equal to `0`.

## Examples

```ts
takeLast({ array: [1, 2, 3, 4], count: 2 });
// [3, 4]
takeLast({ array: [1, 2], count: 0 });
// []
takeLast({ array: [1, 2], count: 10 });
// [1, 2]
```

## Edge cases

Returns the last `count` items, in their original order, or fewer when the array is shorter. `count` of `0` returns a new empty array. The result is a new dense array. The input is not mutated. When the argument is an arguments object, `count` is checked before `array`.

For `count` of `0`, the result is a new `[]`. When `count` reaches past the start, the result is a copy of every item, in order. For an empty array, the result is a new `[]`. In a sparse array, holes become `undefined`. For `null` or `"text"`, the result is `undefined`. For a missing or non-numeric `count`, the function throws `TypeError`. For a negative, fractional, or non-finite `count`, the function throws `RangeError`.

`{}`, a typed array, a `Set`, and a generator throw because `count` is missing.
