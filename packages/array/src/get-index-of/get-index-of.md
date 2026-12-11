# `getIndexOf`

Returns the first index of `value`, searching forward.

## Import

```ts
import { getIndexOf, type GetIndexOfArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getIndexOf<Item>(
    getIndexOfArguments: GetIndexOfArgumentsType<Item>,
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
- **Default:** `0`
- **Meaning:** Start index. Negative values count from the end and clamp to `0`. `-Infinity` starts at `0`, and `Infinity` finds nothing, as in `Array#indexOf`. Any other non-integer, `NaN` included, returns `undefined`.

## Examples

```ts
getIndexOf({ array: [1, 2, 1], value: 1 });
// 0
getIndexOf({ array: [1, Number.NaN], value: Number.NaN });
// 1
getIndexOf({ array: [-0], value: 0 });
// 0
getIndexOf({ array: [1, 2, 1], value: 1, fromIndex: 1 });
// 2
```

## Edge cases

Returns the first index of `value`, searching forward from `fromIndex`. Comparison is SameValueZero unless `equals` is set: `NaN` matches `NaN`, and `-0` matches `0`. A negative `fromIndex` counts from the end and is clamped to `0`. An infinite `fromIndex` is clamped as `Array#indexOf` clamps it. Any other non-integer `fromIndex` returns `undefined`. A missing match returns `undefined`, not `-1`. The array is not mutated.

For no match, or an empty array, the result is `undefined`. For a match at index `0`, the result is `0`. For `NaN` searched with the default equality, the result is the `NaN` index. For `-0` searched as `0`, the result is a match. When `equals` is `({ left, right }) => Object.is(left, right)`, `-0` and `0` do not match. A `fromIndex` before the start, `-Infinity` included, is clamped to `0`. For `fromIndex: Infinity`, the result is `undefined`. For any other non-integer `fromIndex`, `NaN` included, the result is `undefined`. A hole matches a search for `undefined`, so its index is returned. For `null`, `{}`, `"text"`, a typed array, a `Set`, or a generator, the result is `undefined`.

`equals` is checked before `array`. A non-function throws `TypeError` even when `array` is not an array:

```text
getIndexOf: expected "equals" to be a function, but received "no".
```
