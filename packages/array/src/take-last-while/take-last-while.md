# `takeLastWhile`

Returns the trailing run of items that satisfy `predicate`.

## Import

```ts
import { takeLastWhile, type TakeLastWhileArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function takeLastWhile<Item>(
    takeLastWhileArguments: TakeLastWhileArgumentsType<Item>,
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
takeLastWhile({
    array: [1, 2, 3, 4],
    predicate: (item) => item > 2,
});
// [3, 4]

takeLastWhile({
    array: [4, 1, 3],
    predicate: (item) => item > 2,
});
// [3]
```

## Edge cases

Returns the trailing run of items that satisfy `predicate`, in their original order. The scan walks from the end to find the cut, then copies that suffix. `[1, 2, 3, 4]` while `item > 2` returns `[3, 4]`. An empty array, and an array whose last item fails, return a new empty array. The input is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When the last item fails, the result is a new `[]`. When every item matches, the result is a new copy, not reversed. An empty array returns `[]`, and `[1]` whose item matches returns `[1]`. For `null` or `"text"`, the result is `undefined`. For a non-array with a valid predicate, the result is `undefined`. When `predicate` is not a function, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `predicate` is missing.
