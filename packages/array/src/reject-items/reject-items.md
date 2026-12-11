# `rejectItems`

Returns the items for which `predicate` is false.

## Import

```ts
import { rejectItems, type RejectItemsArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function rejectItems<Item>(
    rejectItemsArguments: RejectItemsArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to copy from. A non-array returns `undefined`.

### `predicate`

- **Type:** `PredicateType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** Called as `predicate(item, index, array)`. A truthy result drops the item.

## Examples

```ts
rejectItems({
    array: [1, 2, 3, 4],
    predicate: (item) => item % 2 === 0,
});
// [1, 3]
```

## Edge cases

An item is kept when `predicate` returns a falsy result. An empty array, and an array whose every item matches, return a new empty array. The result is a new dense array. The input is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When every item matches, the result is a new `[]`. When no item matches, the result is a new copy. For an empty array, the result is a new `[]`. When the predicate matches `undefined` at a hole, the hole is dropped. For `null` or `"text"`, the result is `undefined`. When `predicate` is not a function, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `predicate` is missing.

```text
rejectItems: expected "predicate" to be a function, but received "no".
```
