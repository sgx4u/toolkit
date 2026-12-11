# `joinItems`

Joins formatted items into one string.

## Import

```ts
import { joinItems } from "@sgx4u/array";
```

## Signature

```ts
function joinItems<Item>(array: readonly Item[]): string | undefined;
function joinItems<Item>(
    joinItemsArguments: JoinItemsArgumentsType<Item>,
): string | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to format and join. A bare array is the same as `{ array }`.

### `separator`

- **Type:** `string`
- **Required:** no
- **Default:** `", "`
- **Meaning:** Text between items, except before the last when `lastSeparator` is set. A value that is not a string throws.

### `lastSeparator`

- **Type:** `string`
- **Required:** no
- **Default:** The `separator`.
- **Meaning:** Text before the last item. Two items use only this value when it is set. A value that is not a string throws.

### `format`

- **Type:** `(item: Item, index: number) => string`
- **Required:** no
- **Default:** String
- **Meaning:** Formats one item.

## Examples

```ts
joinItems({ array: ["A", "B", "C"], lastSeparator: ", and " });
// "A, B, and C"
joinItems({ array: ["A", "B"], lastSeparator: " and " });
// "A and B"
joinItems({ array: ["A"] });
// "A"
joinItems({ array: [] });
// ""
```

## Edge cases

`separator` defaults to `", "`. `format` defaults to `String`. Two items use `lastSeparator` when it is set, otherwise `separator`. Three or more items use `separator` between every pair except the last, then `lastSeparator` (or `separator`) before the last. An item that cannot become a string, such as `Object.create(null)`, throws the engine's own `TypeError`.

`null`, a string, or another non-object returns `undefined`. A non-array `array` returns `undefined`. That includes `{}`, a typed array, a `Set`, and a generator. Zero items returns `""`. One item returns the formatted item with no separator. A present `format` that is not a function, or a present `separator` or `lastSeparator` that is not a string, throws `TypeError` before `array` is read. A hole is formatted with `String`, which produces `"undefined"`. The input array is not mutated.
