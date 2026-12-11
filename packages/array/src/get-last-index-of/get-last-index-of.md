# `getLastIndexOf`

Returns the last index of `value`, searching backward.

## Import

```ts
import { getLastIndexOf, type GetLastIndexOfArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getLastIndexOf<Item>(
    getLastIndexOfArguments: GetLastIndexOfArgumentsType<Item>,
): number | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to search. A non-array returns `undefined`.

### `value`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** The value to find.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Compares `(item, value)`. A non-function throws.

### `fromIndex`

- **Type:** `number`
- **Required:** no
- **Default:** The last index.
- **Meaning:** Start of the backward search. Negative values count from the end. `Infinity` starts at the last index, and `-Infinity` finds nothing, as in `Array#lastIndexOf`. Any other non-integer, `NaN` included, returns `undefined`.

## Examples

```ts
getLastIndexOf({ array: [1, 2, 1, 2], value: 1 });
// 2
getLastIndexOf({ array: [1, 0, -0], value: 0 });
// 2
getLastIndexOf({ array: [1, 2, 1, 2], value: 2, fromIndex: 100 });
// 3
getLastIndexOf({ array: [1, 2, 3], value: 1, fromIndex: -10 });
// undefined
```

## Edge cases

Comparison is SameValueZero unless `equals` is set: `NaN` matches `NaN`, and `-0` matches `0`. `fromIndex` defaults to the last index. A negative index counts from the end. An index past the end, `Infinity` included, starts at the last index. An index that falls before the start, `-Infinity` included, or any other non-integer returns `undefined`. A missing match returns `undefined`, not `-1`. The array is not mutated.

For no match, or an empty array, the result is `undefined`. For a match at index `0`, the result is `0`. For `NaN`, the result is the last `NaN` index. For `-0` and `0` with the default equality, the result is a match. When `equals` is `({ left, right }) => Object.is(left, right)`, `-0` and `0` do not match. A `fromIndex` past the end, `Infinity` included, searches from the last index. When `fromIndex` is before the start, `-Infinity` included, the result is `undefined`. For any other non-integer `fromIndex`, `NaN` included, the result is `undefined`. For `null`, `{}`, `"text"`, a typed array, a `Set`, or a generator, the result is `undefined`.

A non-function `equals` throws `TypeError` before the array is checked.
