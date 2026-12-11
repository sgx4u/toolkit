# `getFrequencies`

Returns how often each distinct value appears, in first-seen order.

## Import

```ts
import { getFrequencies } from "@sgx4u/array";
```

## Signature

```ts
function getFrequencies<Item>(
    array: readonly Item[],
): FrequencyEntryType<Item>[] | undefined;
function getFrequencies<Item>(
    getFrequenciesArguments: GetFrequenciesArgumentsType<Item>,
): FrequencyEntryType<Item>[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to count. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function. Omit it to count the items themselves.

## Examples

```ts
getFrequencies({ array: ["a", "b", "a"] });
// [
//   { value: "a", item: "a", count: 2 },
//   { value: "b", item: "b", count: 1 },
// ]

getFrequencies({ array: [] });
// undefined
```

## Edge cases

Each entry is `{ value, item, count }`. `value` is the item, or the `by` result when `by` is set. `item` is the first occurrence. Keys use SameValueZero. Numbers are not required.

When `[]`, or `array` is not an array, the result is `undefined`, not `[]`. A sparse hole is counted as `undefined`. `NaN` matches `NaN`. When `by` is not an iteratee, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The result is a new array. The input is not mutated.
