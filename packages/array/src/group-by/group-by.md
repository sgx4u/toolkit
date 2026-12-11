# `groupBy`

Groups items by a key, keeping the first-seen group order.

## Import

```ts
import { groupBy, type GroupByArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function groupBy<Item>(
    groupByArguments: GroupByArgumentsType<Item> & { asMap: true },
): Map<unknown, Item[]> | undefined;

function groupBy<Item>(
    groupByArguments: GroupByArgumentsType<Item> & { asMap?: false },
): Record<string, Item[]> | undefined;

function groupBy<Item>(
    groupByArguments: GroupByArgumentsType<Item>,
): Map<unknown, Item[]> | Record<string, Item[]> | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to group.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** Property key or function.

### `asMap`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** `true` returns a `Map` of the original keys.

## Examples

```ts
groupBy({ array: ["red", "blue", "red"], by: (item) => item });
// { red: ["red", "red"], blue: ["blue"] }
```

## Edge cases

JavaScript enumerates integer-like record keys in numeric order. Every other string key stays in first-seen order. Without `asMap`, a key that cannot become a string, such as `Object.create(null)`, throws the engine's own `TypeError` from `String(key)`. A `Map` keeps such a key as it is.

Distinct objects share the record key `"[object Object]"`. A `Map` keeps those objects separate. `NaN` groups with `NaN`, and `-0` groups with `0`. A symbol key becomes its `Symbol(description)` text, so two symbols with the same description, and the string `"Symbol(description)"`, share one record key.

Groups items by a key and keeps the first-seen group order. `asMap: true` returns a `Map` whose keys are the original `by` results. The default is a record whose keys are `String(key)`.

A non-object returns `undefined`. A non-array `array` returns `undefined` when `by` is valid. An invalid `by` throws `TypeError` before the array is checked. An empty array returns `{}` or an empty `Map`. Holes are read as `undefined`. The input is not mutated. Each bucket is a new array. The record has a `null` prototype, like `Object.groupBy`, so a key that is not in it, such as `"constructor"`, reads as `undefined`, and `__proto__` is stored as an own key.
