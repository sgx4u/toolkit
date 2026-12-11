# `createComparator`

Builds a comparator from the same keys `sortBy` accepts.

## Import

```ts
import {
    createComparator,
    type CreateComparatorArgumentsType,
} from "@sgx4u/array";
```

## Signature

```ts
function createComparator<Item>(
    createComparatorArguments: CreateComparatorArgumentsType<Item>,
): (left: Item, right: Item) => -1 | 0 | 1;
```

## Parameters

### `keys`

- **Type:** `readonly SortKeyType<Item>[]`
- **Required:** yes
- **Default:**
- **Meaning:** Keys from left to right. An empty list ties every pair.

### `direction`

- **Type:** `DirectionType`
- **Required:** no
- **Default:** `"ascending"`
- **Meaning:** Default direction. A key can override it.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** BCP 47 tag or list.

### `numeric`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, `"item2"` comes before `"item10"`.

### `sensitivity`

- **Type:** `"base" | "accent" | "case" | "variant"`
- **Required:** no
- **Default:** `"variant"`
- **Meaning:** Collator sensitivity.

### `nulls`

- **Type:** `"first" | "last"`
- **Required:** no
- **Default:** `"last"`
- **Meaning:** Where nullish keys, `NaN`, and invalid dates go.

## Examples

```ts
createComparator({ keys: ["name"], locale: "en-US" });
```

## Edge cases

Numbers and bigints compare by value, dates by time, booleans `false` before `true`, and every other key as text through the collator. Keys of different kinds order by kind, in that order. `null`, `undefined`, `NaN`, and an invalid date use `nulls`, which defaults to `"last"`. That placement does not flip with direction. The comparator it returns throws the engine's own `TypeError` from the comparison when a key cannot become a primitive value, such as `Object.create(null)`.

A key function is called with the item, index `0`, and a one-element array containing that item. A pairwise comparator has no source array, so the index is not an index into a larger list.

The result is `(left, right) => -1 | 0 | 1`. It does not take an array and does not return `undefined`. Invalid keys throw.

`null`, a non-object, a bare array of keys instead of `{ keys }`, and a missing `keys` throw `TypeError`. `keys` must be an array of property keys, functions, or key objects. An error about one key names its position, such as `keys[0]` or `keys[0].direction`. An unknown `direction`, `sensitivity`, or `nulls` throws `RangeError`. An invalid locale throws `RangeError`. `0` means the keys tied. This comparator does not look at an original index, so a stable sort has to come from the caller, such as `Array#toSorted`.
