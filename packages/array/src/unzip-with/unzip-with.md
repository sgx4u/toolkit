# `unzipWith`

Turns rows into columns and combines each column.

## Import

```ts
import { unzipWith } from "@sgx4u/array";
```

## Signature

```ts
function unzipWith<Result>(
    unzipWithArguments: UnzipWithArgumentsType<Result>,
): Result[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly unknown[]`
- **Required:** yes
- **Default:**
- **Meaning:** Rows. A non-array slot is an empty row.

### `combine`

- **Type:** `(items: unknown[], index: number) => Result`
- **Required:** yes
- **Default:**
- **Meaning:** Called once per column, with the column as one array and its index.

## Examples

```ts
unzipWith({
    array: [
        [1, 2],
        [3, 4],
    ],
    combine: ([left, right]) => Number(left) + Number(right),
});
// [4, 6]

unzipWith({
    array: [[1, 2], [3]],
    combine: (column) => column,
});
// [[1, 3], [2, undefined]]
```

## Edge cases

A shorter row contributes `undefined` for each missing cell. A slot that is not an array counts as an empty row.

Turns rows into columns, then calls `combine(items, index)` for each column, where `items` is the column as one array. A column of many rows never overflows the call stack, because it is not spread into arguments. The input is not mutated.

`null`, a string, or another non-object returns `undefined`. A non-array `array` returns `undefined` when `combine` is a function. That includes `{}`, a typed array, a `Set`, and a generator passed as `array`. `combine` that is missing or not a function throws `TypeError` before `array` is read. An empty list, or rows with no cells, returns `[]` and does not call `combine`. A hole is passed as `undefined`. The input is not mutated.
