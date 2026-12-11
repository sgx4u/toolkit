# `splitWhen`

Splits an array at the first item that satisfies `predicate`.

## Import

```ts
import { splitWhen, type SplitWhenArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function splitWhen<Item>(
    splitWhenArguments: SplitWhenArgumentsType<Item>,
): [Item[], Item[]] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to split. A non-array returns `undefined`.

### `predicate`

- **Type:** `PredicateType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** Called as `predicate(item, index, array)`. The first match starts the right side.

## Examples

```ts
splitWhen({
    array: [1, 2, 3, 4],
    predicate: (item) => item > 2,
});
// [[1, 2], [3, 4]]

splitWhen({
    array: [1, 2, 3, 4],
    predicate: () => false,
});
// [[1, 2, 3, 4], []]
```

## Edge cases

The first item that satisfies `predicate` starts the right side. When no item matches, the right side is a new empty array and the left side is a dense copy. Both sides are new arrays. Holes become `undefined`. The input is not mutated. When the argument is an arguments object, `predicate` is checked before `array`.

When the first item matches, the result is `[[], copy]`. When no item matches, the result is `[copy, []]`. For an empty array, the result is `[[], []]`. A hole that matches starts the right side. For `null` or `"text"`, the result is `undefined`. When `predicate` is not a function, the function throws `TypeError`.

`{}`, a typed array, a `Set`, and a generator throw because `predicate` is missing.
