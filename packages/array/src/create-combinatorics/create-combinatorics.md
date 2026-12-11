# `createCombinatorics`

Returns a frozen set of combinatorics helpers.

## Import

```ts
import { createCombinatorics } from "@sgx4u/array/combinatorics";
```

## Signature

```ts
function createCombinatorics(
    config?: ArrayConfigType,
): CombinatoricsToolkitType;
```

These functions do not read the config. Invalid config still throws at creation, so a shared `ArrayConfigType` fails in one place.

## Parameters

### `equals`

- **Type:** `EqualsType<unknown>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Equality used by every function that has an `equals` option, except `diffArraysByKey`.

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
import { createCombinatorics } from "@sgx4u/array/combinatorics";

const combinatorics = createCombinatorics();
combinatorics.getPairs([1, 2, 3]);
// [[1, 2], [1, 3], [2, 3]]
```

## Edge cases

Returns the combinatorics helpers. Import it from `@sgx4u/array/combinatorics`.

`createCombinatorics({ concurrency: 0 })` throws `RangeError`. The returned object is frozen. Throws `TypeError` when `config` is not an object, or a field has the wrong type.
