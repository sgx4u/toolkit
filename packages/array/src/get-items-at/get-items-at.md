# `getItemsAt`

Returns the items at `indexes`, skipping indexes that cannot be read.

## Import

```ts
import { getItemsAt, type GetItemsAtArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getItemsAt<Item>(
    getItemsAtArguments: GetItemsAtArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to read. A non-array returns `undefined`.

### `indexes`

- **Type:** `readonly unknown[]`
- **Required:** yes
- **Default:**
- **Meaning:** Positions to read. Must be an array. Bad entries are skipped.

## Examples

```ts
getItemsAt({ array: ["a", "b", "c"], indexes: [2, 0, 0] });
// ["c", "a", "a"]
getItemsAt({ array: ["a", "b", "c"], indexes: [-1, 5, 1.5] });
// ["c"]
```

## Edge cases

Returns the items at `indexes`, in that order. A negative index counts from the end. An out-of-range index and a non-integer are skipped. Duplicates are kept. A hole is returned as `undefined` and is not skipped. The result is a new array. Neither array is mutated. When the argument is an arguments object, `indexes` is checked before `array`.

A duplicate index repeats the item. A negative index counts from the end. An out-of-range index is skipped. A non-integer index, including a string, is skipped. For an empty `indexes` array, the result is a new `[]`. A hole is included as `undefined`. For `null` or `"text"`, the result is `undefined`. For a non-array `array` with a real `indexes` array, the result is `undefined`. When `indexes` is not an array, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `indexes` is missing. A bad `indexes` throws even when `array` is not an array.

```text
getItemsAt: expected "indexes" to be an array, but received "no".
```
