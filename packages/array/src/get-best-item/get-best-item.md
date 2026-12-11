# `getBestItem`

Returns the item that wins a left-to-right comparison.

## Import

```ts
import { getBestItem } from "@sgx4u/array";
```

## Signature

```ts
function getBestItem<Item>(
    getBestItemArguments: GetBestItemArgumentsType<Item>,
): Item | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to compare.

### `isBetter`

- **Type:** `(candidate: Item, champion: Item) => boolean`
- **Required:** yes
- **Default:**
- **Meaning:** Function `(candidate, champion) => boolean`.

## Examples

```ts
getBestItem({
    array: ["aa", "b", "ccc"],
    isBetter: (candidate, champion) => candidate.length > champion.length,
});
// "ccc"

getBestItem({ array: [], isBetter: () => true });
// undefined
```

## Edge cases

The first item is the champion. Each later item replaces it when `isBetter(candidate, champion)` is true.

When `[]`, or `array` is not an array, the result is `undefined`. When `isBetter` always returns false, the result is the first item. When `isBetter` is not a function, the function throws `TypeError`. A non-function `isBetter` throws `TypeError` before the array is checked.

The input array is not mutated.
