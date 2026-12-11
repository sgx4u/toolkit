# `drop`

Returns the items after skipping the first `count` items.

## Import

```ts
import { drop, type DropArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function drop<Item>(dropArguments: DropArgumentsType<Item>): Item[] | undefined;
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
- **Meaning:** How many leading items to skip. A finite integer greater than or equal to `0`.

## Examples

```ts
drop({ array: [1, 2, 3], count: 1 });
// [2, 3]
drop({ array: [1, 2], count: 0 });
// [1, 2]
drop({ array: [1, 2], count: 10 });
// []
```

## Edge cases

Skipping more items than the array holds returns a new empty array. `count` of `0` returns a copy of every item. The result is a new dense array. The input is not mutated. When the argument is an arguments object, `count` is checked before `array`.

For `count` of `0`, the result is a new copy of every item. When `count` reaches past the end, the result is a new `[]`. For an empty array, the result is a new `[]`. In a sparse array, holes become `undefined`. For `null` or `"text"`, the result is `undefined`. For a missing or non-numeric `count`, the function throws `TypeError`. For a negative, fractional, or non-finite `count`, the function throws `RangeError`.

`{}`, a typed array, a `Set`, and a generator throw because `count` is missing.
