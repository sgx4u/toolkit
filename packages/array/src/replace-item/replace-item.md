# `replaceItem`

Replaces the first match, or every match, and returns a new array.

## Import

```ts
import { replaceItem } from "@sgx4u/array";
```

## Signature

```ts
function replaceItem<Item>(
    replaceItemArguments: ReplaceItemArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Source array.

### `item`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** Item to find.

### `replacement`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** Value written in place of a match.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Compares an element with `item`. `NaN` equals `NaN`.

### `all`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** Replace every match instead of the first. A value that is not a boolean throws `TypeError`.

## Examples

```ts
replaceItem({ array: [1, 2, 1], item: 1, replacement: 9 });
// [9, 2, 1]
replaceItem({
    array: [1, 2, 1],
    item: 1,
    replacement: 9,
    all: true,
});
// [9, 2, 9]
```

## Edge cases

Replaces the first value equal to `item`, or every match when `all` is true, and returns a new array. The input is not mutated.

`null`, `{}`, a string, a typed array, a `Set`, or a generator returns `undefined`. No match, including an empty array, returns a shallow copy. A present `equals` that is not a function throws `TypeError`, even when `array` is invalid. A frozen array is not mutated. The result is a new array. A hole equals `undefined` under SameValueZero.
