# `isSorted`

Reports whether each item is less than or equal to the next item.

## Import

```ts
import { isSorted, type IsSortedArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function isSorted<Item>(array: readonly Item[]): boolean;
function isSorted<Item>(
    isSortedArguments: IsSortedArgumentsType<Item>,
): boolean;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to test. A bare array is the same as `{ array }`.

### `keys`

- **Type:** `readonly SortKeyType<Item>[]`
- **Required:** no
- **Default:** The item, with the call-level direction.
- **Meaning:** Omit them to compare the items themselves.

### `direction`

- **Type:** `DirectionType`
- **Required:** no
- **Default:** `"ascending"`
- **Meaning:** Direction used when a key does not set one.

### `locale`

- **Type:** `string | readonly string[]`
- **Required:** no
- **Default:** The runtime locale.
- **Meaning:** BCP 47 tag or list.

### `numeric`

- **Type:** `boolean`
- **Required:** no
- **Default:** `false`
- **Meaning:** When `true`, `"item2"` is before `"item10"`.

### `sensitivity`

- **Type:** `"base" | "accent" | "case" | "variant"`
- **Required:** no
- **Default:** `"variant"`
- **Meaning:** Collator sensitivity.

### `nulls`

- **Type:** `"first" | "last"`
- **Required:** no
- **Default:** `"last"`
- **Meaning:** Where `null`, `undefined`, `NaN`, and invalid-date keys go. Direction does not flip this.

## Examples

```ts
isSorted({ array: [1, 2, 3], locale: "en-US" });
// true
```

## Edge cases

When `keys` is omitted, the items themselves are compared with the call-level direction, locale, numeric mode, sensitivity, and null placement. A key that cannot become a primitive value, such as `Object.create(null)`, throws the engine's own `TypeError` from the comparison instead of returning `false`.

Reports whether each item is less than or equal to the next item under the same rules as `sortBy`. An empty array and a one-item array are sorted. A non-array returns `false`. Invalid keys or options return `false` before the array is checked, whatever its length. This function does not throw for those mistakes. An error thrown by your own key function propagates.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `false`. A non-array `array` returns `false`. Equal neighbors are sorted. Holes are `undefined` and follow `nulls`. The input is not mutated. An iteratee that throws still throws.
