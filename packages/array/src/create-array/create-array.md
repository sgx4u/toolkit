# `createArray`

Returns a frozen set of root functions with `config` bound in.

## Import

```ts
import { createArray } from "@sgx4u/array";
```

## Signature

```ts
function createArray(config?: ArrayConfigType): ArrayToolkitType;
```

## Parameters

### `equals`

- **Type:** `EqualsType<unknown>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Equality used by every function that has an `equals` option, except `diffArraysByKey`, because its `equals` decides whether two items with the same key changed. The sorted-search functions have no `equals`: `binarySearch` always matches keys by SameValueZero, and so does `getUniqueSorted`.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** BCP 47 language tag or list, used by `sortBy`, `sortNatural`, `createComparator`, and `isSorted`, and by `binarySearch`, `getSortedInsertIndex`, `getSortedLastInsertIndex`, `insertSorted`, and `mergeSorted`.

### `numeric`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When true, string keys that contain numbers are compared as numbers (`"item2"` before `"item10"`). Used by the same functions as `locale`, except `sortNatural`, which always compares numbers in strings as numbers.

### `sensitivity`

- **Type:** `"base" | "accent" | "case" | "variant"`
- **Required:** no
- **Default:** `"variant"`
- **Meaning:** Collator sensitivity for `sortBy`, `sortNatural`, `createComparator`, `isSorted`, and the sorted-search functions (`binarySearch`, `getSortedInsertIndex`, `getSortedLastInsertIndex`, `insertSorted`, `mergeSorted`).

### `nulls`

- **Type:** `"first" | "last"`
- **Required:** no
- **Default:** `"last"`
- **Meaning:** Where nullish sort keys, `NaN` keys, and invalid-date keys go in `sortBy`, `sortNatural`, `createComparator`, `isSorted`, and the sorted-search functions (`binarySearch`, `getSortedInsertIndex`, `getSortedLastInsertIndex`, `insertSorted`, `mergeSorted`).

### `random`

- **Type:** `() => number`
- **Required:** no
- **Default:** `Math.random`
- **Meaning:** Source of randomness for shuffle and sample. Must return a number in `[0, 1)`. A per-call `seed` wins over this function.

### `concurrency`

- **Type:** `number`
- **Required:** no
- **Default:** `Infinity`
- **Meaning:** Maximum number of in-flight promises for async helpers on `createAsyncArray`.

## Examples

```ts
const arrays = createArray({ locale: "en-IN", numeric: true });

arrays.sortBy({
    array: ["item10", "item2"],
    keys: [(item) => item],
});
// ["item2", "item10"]
```

## Edge cases

A per-call value replaces the bound one. A per-call `seed` wins over a bound `random`.

Returns a frozen object of every root function, with shared defaults bound in. There is no global default. Two instances do not affect each other or the standalone functions.

`createArray()` uses the built-in defaults. For `createArray({ concurrency: 0 })`, the function throws `RangeError`. For `createArray({ random: 1 })`, the function throws `TypeError`. For `createArray(null)`, the function throws `TypeError`.

The returned object is frozen. It is not an array, and it does not include `createArray`.
