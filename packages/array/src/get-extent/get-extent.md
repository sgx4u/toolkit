# `getExtent`

Returns the first minimum item and the first maximum item.

## Import

```ts
import { getExtent } from "@sgx4u/array";
```

## Signature

```ts
function getExtent<Item>(array: readonly Item[]): ExtentType<Item> | undefined;
function getExtent<Item>(
    getExtentArguments: GetExtentArgumentsType<Item>,
): ExtentType<Item> | undefined;
```

`GetExtentArgumentsType` is `{ array, by? }`. A bare array is the same as `{ array }`. `ExtentType` is `{ min: Item; max: Item }`.

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to compare.

### `by`

- **Type:** `IterateeType<Item, number>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Optional property key or function. Omit it to compare the items themselves.

## Examples

```ts
getExtent({ array: [2, 1, 3, 1] });
// { min: 1, max: 3 }
getExtent([2, 1, 3]);
// { min: 1, max: 3 }
getExtent({ array: [] });
// undefined
```

## Edge cases

Ties keep the earlier item. When `by` is omitted, items are compared with `<` and `>`. When `by` is set, the finite numbers are compared and the result is still the items.

Returns the first minimum item and the first maximum item as `{ min, max }`.

When `[]`, or `array` is not an array, the result is `undefined`. When minimums or maximums tie, the result is the earlier item. When `by` is omitted and an item is not a number, items are compared with `<` and `>`. When `by` is omitted and an item is `NaN`, an invalid `Date`, `undefined`, a hole, or any other value that is not ordered against itself, the function throws `TypeError`, because the result would depend on where that item sits. When comparing an item throws, even in a one-item array (for example for a Symbol, or an object with no primitive value), that error propagates. When `by` is set and a value is not a finite number, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The input array is not mutated.
