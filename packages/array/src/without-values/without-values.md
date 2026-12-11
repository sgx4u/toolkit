# `withoutValues`

Copies `array` without the items that appear in `values`.

## Import

```ts
import { withoutValues, type WithoutValuesArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function withoutValues<Item>(
    withoutValuesArguments: WithoutValuesArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to filter.

### `values`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Values to remove.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero (`NaN` equals `NaN`, and `-0` equals `0`)
- **Meaning:** Equality for an item and a value.

## Examples

```ts
withoutValues({ array: [1, 2, 2, 3, 1], values: [2] });
// [1, 3, 1]
```

## Edge cases

Duplicates that are not excluded stay, in the original order. It does not remove duplicates. The result is always a new array. `values` must be an array.

A non-array `values` returns `undefined`. A non-array `array` returns `undefined`. A non-function `equals` throws `TypeError` before the arrays are checked. An empty `values` list returns a copy of `array`. `NaN` matches `NaN`, and `-0` matches `0`. Holes are `undefined`. The inputs are not mutated.
