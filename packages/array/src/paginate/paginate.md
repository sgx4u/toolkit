# `paginate`

Returns one page of items plus the metadata for a pager.

## Import

```ts
import { paginate } from "@sgx4u/array";
```

## Signature

```ts
function paginate<Item>(
    paginateArguments: PaginateArgumentsType<Item>,
): PageResultType<Item> | undefined;
```

`PageResultType` is `{ items, page, pageSize, pageCount, totalCount, offset, hasPreviousPage, hasNextPage }`.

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
paginate({ array: ["a", "b", "c", "d", "e"], page: 2, pageSize: 2 });
// items: ["c", "d"], pageCount: 3, offset: 2, hasPreviousPage: true, hasNextPage: true

paginate({ array: ["a"], page: 3, pageSize: 1 });
// items: [], pageCount: 1, offset: 2, hasNextPage: false
```

## Edge cases

A page past the end has `items: []` and still reports that metadata.

`pageCount` is `0` when the source is empty, and otherwise `Math.ceil(totalCount / pageSize)`. `offset` is `(page - 1) * pageSize`. `hasPreviousPage` is `page > 1 && totalCount > 0`. `hasNextPage` is `page < pageCount`.

`page` is 1-based.

When `array` is not an array, the result is `undefined`. An invalid `page` or `pageSize` throws before the array is checked. For an empty source, `pageCount` is `0`, `items` is `[]`, and both neighbour flags are false. When `page` is past the end, `items` is `[]`. Metadata stays accurate. When `pageSize` is `1`, each page holds one item. When `page` is less than 1, the function throws `RangeError`. When `page` is not a finite integer, the function throws `TypeError` or `RangeError`. When `pageSize` is not a positive integer, the function throws `TypeError` or `RangeError`. When `(page - 1) * pageSize` is above `Number.MAX_SAFE_INTEGER`, such as `page: 1e308`, the function throws `RangeError` before the array is checked, because the offset could not be exact. A sparse hole is an `undefined` element in a dense `items` array.

`items` is a new array. The input is not mutated.
