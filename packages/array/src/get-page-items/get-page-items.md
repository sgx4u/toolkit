# `getPageItems`

Returns the items on one page and nothing else.

## Import

```ts
import { getPageItems } from "@sgx4u/array";
```

## Signature

```ts
function getPageItems<Item>(
    getPageItemsArguments: GetPageItemsArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to page.

### `page`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** 1-based page number. A finite integer greater than or equal to 1.

### `pageSize`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** Maximum items on a page. A positive integer.

## Examples

```ts
getPageItems({ array: ["a", "b", "c"], page: 2, pageSize: 2 });
// ["c"]
getPageItems({ array: ["a"], page: 3, pageSize: 1 });
// []
```

## Edge cases

Returns only the items on one page. `page` is 1-based. A page past the end returns `[]` when the array is valid, not `undefined`.

When `array` is not an array, the result is `undefined`. An invalid `page` or `pageSize` throws before the array is checked. When `page` is past the end, or an empty source, the result is `[]`. When `page` is less than 1, the function throws `RangeError`. When `page` is not a finite integer, the function throws `TypeError` or `RangeError`. When `pageSize` is not a positive integer, the function throws `TypeError` or `RangeError`. When `(page - 1) * pageSize` is above `Number.MAX_SAFE_INTEGER`, such as `page: 1e308`, the function throws `RangeError` before the array is checked, because the offset could not be exact. A sparse hole is `undefined` in a dense array.

The result is a new array. The input is not mutated.
