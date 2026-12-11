# `createAsyncArray`

Returns a frozen set of async helpers with `config` bound in.

## Import

```ts
import { createAsyncArray } from "@sgx4u/array/async";
```

## Signature

```ts
function createAsyncArray(config?: ArrayConfigType): AsyncArrayToolkitType;
```

`concurrency` defaults to `Infinity`. A per-call `concurrency` replaces it. Other config fields are validated and ignored.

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
const arrays = createAsyncArray({ concurrency: 4 });
await arrays.mapAsync({
    array: [1, 2, 3],
    mapper: async (item) => item,
});
// [1, 2, 3]
```

## Edge cases

Returns the async helpers with `concurrency` bound in. Import it from `@sgx4u/array/async`.

`createAsyncArray({ concurrency: 0 })` throws `RangeError`. The returned object is frozen. Throws `TypeError` when `config` is not an object, or a field has the wrong type.
