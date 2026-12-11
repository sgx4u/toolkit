# `groupByKeys`

Groups items once for each key, nesting one null-prototype record per key.

## Import

```ts
import { groupByKeys, type GroupByKeysArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function groupByKeys<Item>(
    groupByKeysArguments: GroupByKeysArgumentsType<Item>,
): unknown;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to group.

### `keys`

- **Type:** `readonly IterateeType<Item>[]`
- **Required:** yes
- **Default:**
- **Meaning:** One iteratee per nesting level, from the outside inward.

## Examples

```ts
groupByKeys({
    array: [
        { city: "Paris", kind: "a" },
        { city: "Lima", kind: "a" },
    ],
    keys: ["city", "kind"],
});
// { Paris: { a: [{ city: "Paris", kind: "a" }] }, Lima: { a: [...] } }
```

## Edge cases

Record keys are `String(key)`, so distinct objects share `"[object Object]"`. A symbol key becomes its description text, such as `"Symbol(id)"`. The first key sees the original array. Later keys see the group produced by the previous key, and the index restarts inside that group. A key that cannot become a string, such as `Object.create(null)`, throws the engine's own `TypeError` from `String(key)`.

The deepest value is an `Item[]`. An empty `keys` list returns a shallow copy of the array. The return type is `unknown` because the depth follows `keys`.

A non-object returns `undefined`. A non-array `array` returns `undefined` when every key is an iteratee. `keys` must be an array. Any other value throws `TypeError`, including when `array` is also invalid. An entry that is not a property key or a function throws `TypeError` whose message names the entry, such as `keys[1]`. `keys: []` returns a new array. Holes in that copy are `undefined`. The input is not mutated. The record has a `null` prototype, like `Object.groupBy`, so a key that is not in it, such as `"constructor"`, reads as `undefined`, and `__proto__` is stored as an own key.
