# `isDisjoint`

Reports whether two arrays share no item.

## Import

```ts
import { isDisjoint, type IsDisjointArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function isDisjoint<Item>(
    isDisjointArguments: IsDisjointArgumentsType<Item>,
): boolean;
```

## Parameters

### `first`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The first array.

### `second`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The second array.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero (`NaN` equals `NaN`, and `-0` equals `0`)
- **Meaning:** An invalid value makes the result `false`.

## Examples

```ts
isDisjoint({ first: [1, 2], second: [3, 4] });
// true
```

## Edge cases

Empty arrays are disjoint. `[NaN]` and `[NaN]` are not disjoint, because `NaN` matches `NaN`. Bad input never throws. An error thrown by your own `equals` propagates.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `false`. Either side not being an array returns `false`. A non-function `equals` returns `false`. `-0` and `0` count as the same item. Holes are `undefined`. The inputs are not mutated.
