# `take`

Returns the first `count` items, or fewer when the array is shorter.

## Import

```ts
import { take, type TakeArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function take<Item>(takeArguments: TakeArgumentsType<Item>): Item[] | undefined;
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
- **Meaning:** How many leading items to keep. A finite integer greater than or equal to `0`.

## Examples

```ts
take({ array: [1, 2, 3, 4], count: 2 });
// [1, 2]
take({ array: [1, 2], count: 0 });
// []
take({ array: [1, 2], count: 10 });
// [1, 2]
```

## Edge cases

`count` of `0` returns a new empty array. The result is a new dense array, so a hole becomes `undefined`. The input is not mutated. When the argument is an arguments object, `count` is checked before `array`.

For `count` of `0`, the result is a new `[]`. When `count` reaches past the end, the result is a copy of every item. For an empty array, the result is a new `[]`. In a sparse array, holes become `undefined`. For `null`, `"text"`, the result is `undefined`. For a non-array with a valid `count`, the result is `undefined`. When a missing `count`, or `count` that is not a number, the function throws `TypeError`. For a negative, fractional, or non-finite `count`, the function throws `RangeError`.

`{}`, a typed array, a `Set`, and a generator are objects without `count`, so they throw. `count` is checked even when `array` is not an array.

```text
take: expected "count" to be a finite integer greater than or equal to 0, but received -1.
```
