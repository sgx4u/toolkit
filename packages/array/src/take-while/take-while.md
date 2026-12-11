# `takeWhile`

Returns the leading run of items that satisfy `predicate`.

## Import

```ts
import { takeWhile, type TakeWhileArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function takeWhile<Item>(
    takeWhileArguments: TakeWhileArgumentsType<Item>,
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
takeWhile({
    array: [1, 2, 0, 3],
    predicate: (item) => item > 0,
});
// [1, 2]
```

## Edge cases

The copy stops before the first item that does not satisfy `predicate`. An empty array, and an array whose first item fails, return a new empty array. The result is a new dense array. The input is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When the first item fails, the result is a new `[]`. When every item matches, the result is a new copy. For an empty array, the result is a new `[]`. When a hole fails the predicate, the run stops before the hole. For `null` or `"text"`, the result is `undefined`. For a non-array with a valid predicate, the result is `undefined`. When `predicate` is not a function, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `predicate` is missing. A bad predicate throws even when `array` is not an array.
