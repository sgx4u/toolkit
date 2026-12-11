# `indexBy`

Keeps one item for each string key.

## Import

```ts
import {
    indexBy,
    type IndexByArgumentsType,
    type IndexByConflictType,
} from "@sgx4u/array";
```

## Signature

```ts
function indexBy<Item>(
    indexByArguments: IndexByArgumentsType<Item>,
): Record<string, Item> | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to index.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** yes
- **Default:**
- **Meaning:** Property key or function.

### `onConflict`

- **Type:** `IndexByConflictType`
- **Required:** no
- **Default:** `"last"`
- **Meaning:** Which duplicate to keep.

## Examples

```ts
indexBy({
    array: [
        { id: "a", name: "one" },
        { id: "a", name: "two" },
    ],
    by: "id",
});
// { a: { id: "a", name: "two" } }
```

## Edge cases

The key is `String(by(item))`, so distinct objects share `"[object Object]"`. `onConflict` defaults to `"last"`. `"first"` keeps the earliest item. `"throw"` throws `RangeError` when a key is repeated. A key that cannot become a string, such as `Object.create(null)`, throws the engine's own `TypeError` from `String(key)`.

A non-object returns `undefined`. A non-array `array` returns `undefined` when `by` and `onConflict` are valid. An invalid `by` throws `TypeError`. An unknown `onConflict` throws `RangeError`. Both are checked before `array`. `"throw"` uses this message: `indexBy: expected "by" not to produce a duplicate key while "onConflict" is "throw", but received "a".`. The key in that message is shown in quotes. Holes are read as `undefined`. The input is not mutated. Key order is first-seen, aside from integer-like keys. The record has a `null` prototype, like `Object.groupBy`, so a key that is not in it, such as `"constructor"`, reads as `undefined`, and `__proto__` is stored as an own key.
