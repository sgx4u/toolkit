# `getMode`

Returns every item whose frequency is maximal, in first-seen order.

## Import

```ts
import { getMode } from "@sgx4u/array";
```

## Signature

```ts
function getMode<Item>(array: readonly Item[]): Item[] | undefined;
function getMode<Item>(
    getModeArguments: GetModeArgumentsType<Item>,
): Item[] | undefined;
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
getMode({ array: ["a", "b", "a"] });
// ["a"]
getMode({ array: ["a", "b"] });
// ["a", "b"]
getMode({ array: [] });
// undefined
```

## Edge cases

Keys use SameValueZero. When `by` is set, frequency is of the key and each mode is the first item of that key. Numbers are not required.

When every item appears once, every item is a mode.

When `[]`, or `array` is not an array, the result is `undefined`. When every item appears once, the result is a new array of every item, in order. `NaN` matches `NaN`. A sparse hole is counted as `undefined`. When `by` is not an iteratee, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The result is a new array. The input is not mutated.
