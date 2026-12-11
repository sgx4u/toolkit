# `sortBy`

Sorts a copy of `array` by one or more keys.

## Import

```ts
import { sortBy, type SortByArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function sortBy<Item>(
    sortByArguments: SortByArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to sort. The array is not mutated.

### `keys`

- **Type:** `readonly SortKeyType<Item>[]`
- **Required:** yes
- **Default:**
- **Meaning:** Keys from left to right. An empty list keeps the original order.

### `direction`

- **Type:** `DirectionType`
- **Required:** no
- **Default:** `"ascending"`
- **Meaning:** Default direction. A key can override it.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** BCP 47 tag or list. Pass it explicitly when the order must not follow the host locale.

### `numeric`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, `"item2"` sorts before `"item10"`.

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
sortBy({
    array: ["item10", "item2"],
    keys: [(item) => item],
    numeric: true,
    locale: "en-US",
});
// ["item2", "item10"]
```

## Edge cases

Numbers and bigints compare by value, dates by time, booleans `false` before `true`, and every other key as text through the collator. Keys of different kinds order by kind, in that order. `null`, `undefined`, `NaN`, and an invalid date use `nulls`, which defaults to `"last"`. That placement does not flip when the direction is descending. An empty `keys` list returns a shallow copy. Each key function is called once, with the item, its original index, and the source array. A key that cannot become a primitive value, such as `Object.create(null)`, throws the engine's own `TypeError` from the comparison.

The sort is stable: equal keys keep their input order. Later keys break ties. A key's direction, locale, numeric mode, sensitivity, and null placement override the call-level defaults.

A non-object returns `undefined`. A non-array `array` returns `undefined` when `keys` and the options are valid. `keys` must be an array. A bad `keys` value throws `TypeError` even when `array` is also invalid. An error about one key names its position, such as `keys[0]` or `keys[0].direction`. An unknown `direction`, `sensitivity`, or `nulls` throws `RangeError`. A non-boolean `numeric` throws `TypeError`. An invalid locale throws `RangeError`. Holes are read as `undefined` and follow `nulls`. The result is a new array.
