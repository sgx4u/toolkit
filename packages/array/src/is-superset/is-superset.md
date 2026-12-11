# `isSuperset`

Reports whether `array` contains every item of `of`.

## Import

```ts
import { isSuperset, type IsSupersetArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function isSuperset<Item>(
    isSupersetArguments: IsSupersetArgumentsType<Item>,
): boolean;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The candidate superset.

### `of`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items that must all appear in `array`.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero (`NaN` equals `NaN`, and `-0` equals `0`)
- **Meaning:** An invalid value makes the result `false`.

## Examples

```ts
isSuperset({ array: [1, 2, 2], of: [2, 1] });
// true
```

## Edge cases

An empty `of` is contained by any array. Multiplicity is ignored. Bad input never throws. An error thrown by your own `equals` propagates.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `false`. Either side not being an array returns `false`. A non-function `equals` returns `false`. `NaN` matches `NaN`, and `-0` matches `0`. Holes are `undefined`. The inputs are not mutated.
