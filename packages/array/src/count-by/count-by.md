# `countBy`

Counts items by a string key, in first-seen key order.

## Import

```ts
import { countBy, type CountByArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function countBy<Item>(
    countByArguments: CountByArgumentsType<Item>,
): Record<string, number> | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to count.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** Property key or function that chooses the bucket.

## Examples

```ts
countBy({ array: ["red", "blue", "red"], by: (item) => item });
// { red: 2, blue: 1 }
```

## Edge cases

Integer-like keys are enumerated in numeric order by JavaScript. Every other string key stays in first-seen order. A key that cannot become a string, such as `Object.create(null)`, throws the engine's own `TypeError` from `String(key)`.

Counts items by `String(by(item))` and keeps the first-seen key order. Distinct objects share `"[object Object]"`. `NaN` counts with `NaN` because both stringify to `"NaN"`. `-0` counts with `0` because both stringify to `"0"`. A symbol key becomes its description text, such as `"Symbol(id)"`.

A non-object returns `undefined`. A non-array `array` returns `undefined` when `by` is valid. An invalid `by` throws `TypeError` before the array is checked. An empty array returns `{}`. Holes are passed to `by` as `undefined`. The input is not mutated. The record has a `null` prototype, like `Object.groupBy`, so a key that is not in it, such as `"constructor"`, reads as `undefined`, and `__proto__` is stored as an own key.
