# `isSubset`

Reports whether every item of `array` appears in `of`.

## Import

```ts
import { isSubset, type IsSubsetArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function isSubset<Item>(
    isSubsetArguments: IsSubsetArgumentsType<Item>,
): boolean;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items that must all appear in `of`.

### `of`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate superset.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero (`NaN` equals `NaN`, and `-0` equals `0`)
- **Meaning:** An invalid value makes the result `false`.

## Examples

```ts
isSubset({ array: [1, 1], of: [1, 2] });
// true
```

## Edge cases

An empty array is a subset of any array, including an empty one. Multiplicity is ignored, so `[1, 1]` is a subset of `[1]`. Bad input never throws. An error thrown by your own `equals` propagates.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `false`. Either side not being an array returns `false`. A non-function `equals` returns `false`. `NaN` matches `NaN`, and `-0` matches `0`. Holes are `undefined`. The inputs are not mutated.
