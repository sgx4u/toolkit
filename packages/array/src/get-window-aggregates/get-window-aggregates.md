# `getWindowAggregates`

Returns a value for each sliding window.

## Import

```ts
import { getWindowAggregates } from "@sgx4u/array";
```

## Signature

```ts
function getWindowAggregates<Item, Result>(
    getWindowAggregatesArguments: GetWindowAggregatesArgumentsType<
        Item,
        Result
    >,
): WindowAggregateType<Item, Result>[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to window.

### `size`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Maximum items in one window. A positive integer.

### `step`

- **Type:** `number`
- **Required:** no
- **Default:** `1`
- **Meaning:** Distance between window starts. Defaults to `1`.

### `aggregate`

- **Type:** `WindowAggregateNameType | ((items: Item[]) => Result)`
- **Required:** yes
- **Default:**
- **Meaning:** `"sum"`, `"mean"`, `"min"`, `"max"`, or `(items) => result`.

### `partial`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Keep a short trailing window. Defaults to `true`.

## Examples

```ts
getWindowAggregates({
    array: [1, 2, 3, 4],
    size: 2,
    step: 2,
    aggregate: "sum",
});
// [
//   { start: 0, end: 2, items: [1, 2], value: 3 },
//   { start: 2, end: 4, items: [3, 4], value: 7 },
// ]
```

## Edge cases

`partial` defaults to `true`, so a short window at the end is kept. `false` drops a window shorter than `size`.

Named aggregates are `"sum"`, `"mean"`, `"min"`, and `"max"`. They require finite numbers. A `"sum"` past `Number.MAX_VALUE` is `Infinity` or `-Infinity`, not an error; `"mean"` does not overflow. A function receives a copy of the window items, so sorting or changing that copy does not change the stored `items`.

Each result is `{ start, end, items, value }`. `end` is exclusive (`start + items.length`). `items` is a new array.

For `[]`, the result is `undefined`. When `array` is not an array, the result is `undefined`. For a non-empty array shorter than `size` with `partial: false`, the result is `[]`. When `size` or `step` is not a positive integer, the function throws `TypeError` or `RangeError`. When `aggregate` is omitted, or is not a supported name or a function, the function throws `RangeError`. When a named aggregate sees a non-finite item, the function throws `TypeError`. When `partial` is not a boolean, the function throws `TypeError`. Each window copies its items, so with `partial` the result holds about `length * min(size, length)` items. When the windows would hold more than 10,000,000 items in all, the function throws `RangeError` before building any. An invalid `size`, `step`, `aggregate`, or `partial` throws before the array is checked.

An empty array does not produce a window of nothing. The input is not mutated.
