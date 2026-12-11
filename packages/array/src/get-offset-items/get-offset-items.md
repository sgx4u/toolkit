# `getOffsetItems`

Returns a dense slice starting at `offset`.

## Import

```ts
import { getOffsetItems } from "@sgx4u/array";
```

## Signature

```ts
function getOffsetItems<Item>(
    getOffsetItemsArguments: GetOffsetItemsArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to slice.

### `offset`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Index of the first item. A finite integer greater than or equal to 0.

### `limit`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Maximum number of items. A finite integer greater than or equal to 0.

## Examples

```ts
getOffsetItems({ array: ["a", "b", "c"], offset: 1, limit: 2 });
// ["b", "c"]
getOffsetItems({ array: ["a"], offset: 0, limit: 0 });
// []
getOffsetItems({ array: ["a"], offset: 4, limit: 1 });
// []
```

## Edge cases

`0` is the first item. `limit` of `0` returns `[]`. An offset past the end returns `[]` when the array is valid.

When `array` is not an array, the result is `undefined`. An invalid `offset` or `limit` throws before the array is checked. When `limit` is `0`, the result is `[]`. When `offset` is past the end, the result is `[]`. When `offset` or `limit` is negative, fractional, or not finite, the function throws `RangeError`. When `offset` or `limit` is not a number, the function throws `TypeError`. A sparse hole is `undefined` in a dense array.

The result is a new array. The input is not mutated.
