# `findIndexes`

Returns every index whose item satisfies `predicate`, in order.

## Import

```ts
import { findIndexes, type FindIndexesArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function findIndexes<Item>(
    findIndexesArguments: FindIndexesArgumentsType<Item>,
): number[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to scan. A non-array returns `undefined` after `predicate` is checked.

### `predicate`

- **Type:** `PredicateType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** Called as `predicate(item, index, array)`. A non-function throws.

## Examples

```ts
findIndexes({
    array: [1, 2, 1],
    predicate: (item) => item === 1,
});
// [0, 2]

findIndexes({ array: [], predicate: () => true });
// []
```

## Edge cases

An empty array, and an array with no match, return a new empty array. A hole is passed to `predicate` as `undefined`. The array is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When nothing matches, the result is a new `[]`. For an empty array, the result is a new `[]`. When the predicate accepts `undefined` at a hole, that index is included. For `null` or `"text"`, the result is `undefined`. For a non-array with a valid predicate, the result is `undefined`. For `{}`, a typed array, a `Set`, or a generator, the function throws `TypeError`. When `predicate` is not a function, the function throws `TypeError`, even when `array` is not an array.

```text
findIndexes: expected "predicate" to be a function, but received "no".
```
