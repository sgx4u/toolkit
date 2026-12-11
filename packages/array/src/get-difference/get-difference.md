# `getDifference`

Keeps unique items from `array` that appear in none of `others`.

## Import

```ts
import { getDifference, type GetDifferenceArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getDifference<Item>(
    getDifferenceArguments: GetDifferenceArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items that may be kept.

### `others`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** Arrays of items to exclude.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** Items are compared with `equals`.
- **Meaning:** When set, exclusion uses SameValueZero on this key.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Used only when `by` is omitted.

## Examples

```ts
getDifference({ array: [1, 2, 2, 3], others: [[2], [4]] });
// [1, 3]
```

## Edge cases

Order is first-seen in `array`. An empty `others` list returns the unique items of `array`. `by` wins over `equals`. The stored value is the original item from `array`.

A missing `others`, a non-array `others`, or a slot that is not an array returns `undefined`. A non-array `array` returns `undefined`. An invalid `by`, or an invalid `equals` when `by` is omitted, throws `TypeError` before the arrays are checked. `NaN` matches `NaN`, and `-0` matches `0`. Holes are `undefined`. The inputs are not mutated.
