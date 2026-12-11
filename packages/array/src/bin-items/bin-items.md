# `binItems`

Builds a numeric histogram.

## Import

```ts
import { binItems } from "@sgx4u/array";
```

## Signature

```ts
function binItems<Item>(
    binItemsArguments: BinItemsArgumentsType<Item>,
): HistogramBinType<Item>[] | undefined;
```

`HistogramBinType` is `{ start, end, count, items }`.

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to bin.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function that returns a finite number.

### `binCount`

- **Type:** `number`
- **Required:** no
- **Default:** Set exactly one of `binCount` and `binWidth`.
- **Meaning:** Positive integer. Do not set this together with `binWidth`.

### `binWidth`

- **Type:** `number`
- **Required:** no
- **Default:** Set exactly one of `binCount` and `binWidth`.
- **Meaning:** Positive finite number. Do not set this together with `binCount`.

### `start`

- **Type:** `number`
- **Required:** no
- **Default:** The minimum value in the data.
- **Meaning:** Left edge. Defaults to the minimum value.

### `end`

- **Type:** `number`
- **Required:** no
- **Default:** The maximum value in the data.
- **Meaning:** Right edge. Defaults to the maximum value.

## Examples

```ts
binItems({ array: [1, 2, 3, 4, 5], binCount: 2 });
// [
//   { start: 1, end: 3, count: 2, items: [1, 2] },
//   { start: 3, end: 5, count: 3, items: [3, 4, 5] },
// ]

binItems({ array: [5, 5], binCount: 2 });
// first bin [5, 6) holds both values; the next bin is empty
```

## Edge cases

When the span is 0 and `binCount` is set, the width is 1, so every value falls in the first bin and the extra bins follow, as long as the value is below about 2^53 in size. From there, adding 1 to it rounds, so the first bins can have zero width and the values can fall in a later bin: `binItems({ array: [2 ** 53], binCount: 3 })` puts the value in the second bin. With a span above 0, `binCount` also gives zero-width bins when `span / binCount` is smaller than the gap between neighbouring numbers near the bounds, as for `binItems({ array: [1, 1 + 2 ** -52], binCount: 4 })`, whose first two bins are empty and have zero width. When `binWidth` is set, the number of bins is 1 when the span is 0 and otherwise `Math.ceil(span / binWidth)`, except that a ratio within a rounding error of a whole number, such as `0.30000000000000004 / 0.1`, counts as that whole number. Each bin ends exactly where the next one starts, every edge is a finite number even for bounds near the largest number, and a value goes in the bin whose edges hold it, or in the last such bin when zero-width bins share an edge. A `binWidth` histogram may extend the last bin past `end` so every bin has that width; values greater than `end` are still excluded. The tolerance grows with the bounds over the width, so once the bounds are about 5e14 times `binWidth`, the count rounds to the nearest whole number and the last bin can be about half a width wider or narrower than `binWidth`, since its edges round too. When `binWidth` is smaller than the gap between neighbouring numbers near the bounds, about one ten-quadrillionth (1e-16) of their size, neighbouring edges round to the same number, so a bin can have zero width.

`start` defaults to the minimum value and `end` defaults to the maximum. Every bin except the last is half-open: `start <= value < end`. The last bin is closed on the right. Values outside `[start, end]` are excluded.

Provide exactly one of `binCount` and `binWidth`.

When `[]`, or `array` is not an array, the result is `undefined`. A bare array throws `TypeError` that asks for the arguments object, because `binCount` or `binWidth` is always needed. When both `binCount` and `binWidth` are set, or neither, the function throws `RangeError`. When `binCount` is not a positive integer, the function throws `TypeError` or `RangeError`. When `binWidth` is not a positive finite number, the function throws `TypeError` or `RangeError`. When `start` or `end` is not finite, the function throws `TypeError` or `RangeError`. When `end` is less than `start`, the function throws `RangeError`. When an item or `by` result is not a finite number, the function throws `TypeError`. A value outside `[start, end]` is excluded. When the computed bin count is not an integer from 1 through 1,000,000, the function throws `RangeError`. An invalid `binCount`, `binWidth`, `start`, `end`, or `by` throws before the array is checked.

Each bin's `items` is a new array. The input is not mutated.
