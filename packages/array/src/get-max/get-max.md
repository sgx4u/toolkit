# `getMax`

Returns the item that is strictly largest.

## Import

```ts
import { getMax } from "@sgx4u/array";
```

## Signature

```ts
function getMax<Item>(array: readonly Item[]): Item | undefined;
function getMax<Item>(
    getMaxArguments: GetMaxArgumentsType<Item>,
): Item | undefined;
```

`GetMaxArgumentsType` is `{ array, by? }`. A bare array is the same as `{ array }`.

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
- **Meaning:** Optional property key or function. When set, items are compared by the finite numbers it returns. When omitted, the items themselves are compared with `>`; if comparing an item throws, even in a one-item array (for example for a Symbol, or an object with no primitive value), that error propagates.

## Examples

```ts
getMax([3, 1, 2]);
// 3
getMax({ array: [{ n: 3 }, { n: 1 }], by: "n" });
// { n: 3 }
getMax([]);
// undefined
```

## Edge cases

Ties keep the earlier item. A candidate replaces the champion only when `candidate > champion`.

The result is the item, not the number extracted by `by`.

When `[]`, or `array` is not an array, the result is `undefined`. When two items compare equal, the result is the earlier item. When `by` is omitted and an item is not a number, items are compared with `>`. When `by` is omitted and an item is `NaN`, an invalid `Date`, `undefined`, a hole, or any other value that is not ordered against itself, the function throws `TypeError`, because the result would depend on where that item sits. When comparing an item throws, even in a one-item array (for example for a Symbol, or an object with no primitive value), that error propagates. When `by` is set and a value is not a finite number, the function throws `TypeError`. When `by` is not an iteratee, the function throws `TypeError`. An invalid `by` throws `TypeError` before the array is checked.

The input array is not mutated.
