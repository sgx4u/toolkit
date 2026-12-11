# `removeItems`

Removes items that match a predicate or equal one of a list of values.

## Import

```ts
import { removeItems } from "@sgx4u/array";
```

## Signature

```ts
function removeItems<Item>(
    removeItemsArguments: RemoveItemsArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Source array.

### `predicate`

- **Type:** `PredicateType<Item>`
- **Required:** no
- **Default:** At least one of `predicate` and `values` is set.
- **Meaning:** Removes an item when it returns true.

### `values`

- **Type:** `readonly Item[]`
- **Required:** no
- **Default:** At least one of `predicate` and `values` is set.
- **Meaning:** Values to remove.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Compares an item with a value. `NaN` equals `NaN`.

## Examples

```ts
removeItems({ array: [1, 2, 3, 2], values: [2] });
// [1, 3]
removeItems({
    array: [1, 2, 3, 4],
    predicate: (item) => item % 2 === 0,
});
// [1, 3]
removeItems({
    array: [1, 2, 3, 4],
    predicate: (item) => item === 1,
    values: [4],
});
// [2, 3]
```

## Edge cases

At least one of `predicate` and `values` is required, even when `array` is not an array.

The input is not mutated. When both matchers are set, an item is removed when either matches.

When `array` is `null`, `{}`, a string, a typed array, a `Set`, or a generator, the result is `undefined`. An argument that is not an object, such as `null`, also returns `undefined`. A bare array throws `TypeError` that asks for the arguments object, because `predicate` or `values` is always needed. An argument object with neither `predicate` nor `values` throws `TypeError`, even when `array` is not an array, with the message `removeItems: expected "predicate" or "values" to be provided, but received neither.`. A present `predicate` that is not a function throws `TypeError`. A present `values` that is not an array throws `TypeError`. A present `equals` that is not a function throws `TypeError`. Those type checks run even when `array` is invalid. Nothing matched returns a shallow copy, including an empty source. A frozen array is not mutated. The result is a new array. A hole is passed to the predicate as `undefined` and can be removed by a matching value.
