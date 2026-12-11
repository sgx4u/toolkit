# `updateWhere`

Updates the first matching item, or every match, and returns a new array.

## Import

```ts
import { updateWhere } from "@sgx4u/array";
```

## Signature

```ts
function updateWhere<Item>(
    updateWhereArguments: UpdateWhereArgumentsType<Item>,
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
- **Required:** yes
- **Default:**
- **Meaning:** Selects items to update.

### `updater`

- **Type:** `(item: Item, index: number) => Item`
- **Required:** yes
- **Default:**
- **Meaning:** Returns the replacement. Required function.

### `all`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Update every match instead of the first. A value that is not a boolean throws `TypeError`.

## Examples

```ts
updateWhere({
    array: [1, 2, 3, 4],
    predicate: (item) => item % 2 === 0,
    updater: (item) => item * 10,
});
// [1, 20, 3, 4]

updateWhere({
    array: [1, 2, 3, 4],
    predicate: (item) => item % 2 === 0,
    updater: (item) => item * 10,
    all: true,
});
// [1, 20, 3, 40]
```

## Edge cases

Updates the first matching item, or every match when `all` is true, and returns a new array. The input is not mutated. `updater` is a function `(item, index) => item`. It is not a stored replacement value.

When `array` is `null`, `{}`, a string, a typed array, a `Set`, or a generator, the result is `undefined`. An argument that is not an object, such as `null`, also returns `undefined`. Nothing matched, including an empty array, returns a shallow copy. A present `predicate` or `updater` that is not a function throws `TypeError` before `array` is checked. A missing `predicate` or `updater` throws `TypeError` too, even when `array` is not an array. A frozen array is not mutated. The result is a new array. A hole is passed to the predicate as `undefined`. The predicate receives the source array. Earlier updates are not visible to later calls, including when `all` is true.
