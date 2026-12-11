# `dropWhile`

Drops the leading run of items that satisfy `predicate`.

## Import

```ts
import { dropWhile, type DropWhileArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function dropWhile<Item>(
    dropWhileArguments: DropWhileArgumentsType<Item>,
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
- **Meaning:** Called as `predicate(item, index, array)`. A hole is `undefined`. A non-function throws.

## Examples

```ts
dropWhile({
    array: [1, 2, 0, 3],
    predicate: (item) => item > 0,
});
// [0, 3]
```

## Edge cases

The first item that does not satisfy `predicate` starts the result. An empty array, and an array whose every item matches, return a new empty array. The result is a new dense array. The input is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When every item matches, the result is a new `[]`. When the first item fails, the result is a new copy. For an empty array, the result is a new `[]`. A hole that fails the predicate is kept. For `null` or `"text"`, the result is `undefined`. When `predicate` is not a function, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `predicate` is missing.
