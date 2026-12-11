# `diffArraysByKey`

Compares two arrays by key.

## Import

```ts
import { diffArraysByKey } from "@sgx4u/array";
```

## Signature

```ts
function diffArraysByKey<Item>(
    diffArraysByKeyArguments: DiffArraysByKeyArgumentsType<Item>,
): KeyedArrayDiffType<Item> | undefined;
```

`KeyedArrayDiffType` is `{ added, removed, updated, moved, unchanged }`.

## Parameters

### `first`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The previous array.

### `second`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The next array.

### `key`

- **Type:** `IterateeType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** A property key or a function. Keys use SameValueZero.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Optional comparer for the two items that share a key. Defaults to SameValueZero.

## Examples

```ts
diffArraysByKey({
    first: [{ id: 1, name: "a" }],
    second: [{ id: 1, name: "b" }],
    key: "id",
    equals: ({ left, right }) => left.name === right.name,
});
// updated: [{ previous: { id: 1, name: "a" }, next: { id: 1, name: "b" } }]
```

## Edge cases

The first occurrence of a key is the primary item. A later duplicate on `first` is an extra removal, and a later duplicate on `second` is an extra addition. Extras are interleaved with the other changes in appearance order.

`moved` is the same key and equal values whose index changed. The indexes are the first occurrence of that key on each side. A changed value is `updated` only, even when the index also changed. A new key is added. A missing key is removed.

Identity is the key, compared with SameValueZero. `equals` decides whether two items that share a key are updated or unchanged.

When either side is not an array, the result is `undefined`. With duplicate keys, the first item is primary. Later copies are extra `removed` or `added`. Equal values at a different index are `moved`, not `unchanged`. For unequal values, different index, the result is `updated` only, not also `moved`. When `key` is not an iteratee, the function throws `TypeError`. When `equals` is not a function, the function throws `TypeError`.

Each list is a new array. The inputs are not mutated.
