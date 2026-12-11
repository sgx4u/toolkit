# `sortNatural`

Sorts a copy with numeric natural order.

## Import

```ts
import { sortNatural, type SortNaturalArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function sortNatural<Item>(array: readonly Item[]): Item[] | undefined;
function sortNatural<Item>(
    sortNaturalArguments: SortNaturalArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to sort. The array is not mutated. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** The item.
- **Meaning:** Property key or function.

### `direction`

- **Type:** `DirectionType`
- **Required:** no
- **Default:** `"ascending"`
- **Meaning:** Sort direction.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** BCP 47 tag or list. Pass it explicitly for a stable order.

### `nulls`

- **Type:** `"first" | "last"`
- **Required:** no
- **Default:** `"last"`
- **Meaning:** Where `null`, `undefined`, `NaN`, and invalid-date keys go.

### `sensitivity`

- **Type:** `"base" | "accent" | "case" | "variant"`
- **Required:** no
- **Default:** `"variant"`
- **Meaning:** Collator sensitivity. `"base"` ignores case and accents. A `createArray` sensitivity is used when the call omits this.

## Examples

```ts
sortNatural({ array: ["item10", "item2", "item1"], locale: "en-US" });
// ["item1", "item2", "item10"]
```

## Edge cases

A function `by` is called once per item, with the item, its original index, and the source array. Omit `by` to sort the items themselves. An item or key that cannot become a primitive value, such as `Object.create(null)`, throws the engine's own `TypeError` from the comparison.

Strings use a collator with `numeric: true`, so `"item2"` comes before `"item10"` for both `en-US` and `en-IN`. Real numbers still compare as numbers. `direction` defaults to `"ascending"`. `nulls` defaults to `"last"` and does not flip when the direction is descending. The sort is stable. Its output is searched with `numeric: true` and the same `direction`, `nulls`, `locale`, and `sensitivity`.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `undefined`. A non-array `array` returns `undefined` when `by`, `direction`, `locale`, `nulls`, and `sensitivity` are valid. An unknown `direction`, `nulls`, or `sensitivity` throws `RangeError`. An invalid `by` throws `TypeError`. Both are checked before `array`. Holes are `undefined` and follow `nulls`. The result is a new array. `sensitivity` defaults to `"variant"`. `"base"` treats `"a"` and `"A"` as equal and keeps their input order.
