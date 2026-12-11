# `isUnique`

Reports whether every item is distinct.

## Import

```ts
import { isUnique, type IsUniqueArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function isUnique<Item>(array: readonly Item[]): boolean;
function isUnique<Item>(
    isUniqueArguments: IsUniqueArgumentsType<Item>,
): boolean;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to scan. A bare array is the same as `{ array }`.

### `by`

- **Type:** `IterateeType<Item>`
- **Required:** no
- **Default:** Items are compared with `equals`.
- **Meaning:** When set, uniqueness uses this key. `equals` is ignored.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Used only when `by` is omitted. An invalid value returns `false`, even for an empty array.

## Examples

```ts
isUnique({ array: [1, 2, 3] });
// true
```

## Edge cases

An empty array is unique. `by` wins over `equals` and uses SameValueZero on the key. Bad input never throws. An error thrown by your own `by` or `equals` propagates.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `false`. An invalid `by`, or an invalid `equals` when `by` is omitted, returns `false`, even for an empty array, because it is read before the array is checked. `NaN` is a duplicate of `NaN`. `-0` is a duplicate of `0`. Holes are `undefined`. The input is not mutated.
