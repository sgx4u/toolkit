# `dropLastWhile`

Drops the trailing run of items that satisfy `predicate`.

## Import

```ts
import { dropLastWhile, type DropLastWhileArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function dropLastWhile<Item>(
    dropLastWhileArguments: DropLastWhileArgumentsType<Item>,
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
- **Meaning:** Called as `predicate(item, index, array)`. A non-function throws.

## Examples

```ts
dropLastWhile({
    array: [1, 2, 3, 4],
    predicate: (item) => item > 2,
});
// [1, 2]

dropLastWhile({
    array: [4, 1, 3],
    predicate: (item) => item > 2,
});
// [4, 1]
```

## Edge cases

The scan walks from the end, then copies the prefix that remains, in its original order. `[1, 2, 3, 4]` while `item > 2` returns `[1, 2]`. An empty array, and an array whose every item matches, return a new empty array. The input is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When every item matches, the result is a new `[]`. When the last item fails, the result is a new copy. For an empty array, the result is a new `[]`. For `null` or `"text"`, the result is `undefined`. When `predicate` is not a function, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `predicate` is missing.
