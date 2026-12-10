# `isEqualArray`

Reports whether two arrays have the same length and the same items in order.

## Import

```ts
import { isEqualArray, type IsEqualArrayArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function isEqualArray<Item>(
    isEqualArrayArguments: IsEqualArrayArgumentsType<Item>,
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
isEqualArray({ first: [1, Number.NaN], second: [1, Number.NaN] });
// true
```

## Edge cases

Reports whether two arrays have the same length and the same items in the same order. A hole equals `undefined`. `NaN` equals `NaN` by default, and `-0` equals `0`. A different order is not equal. Bad input never throws. An error thrown by your own `equals` propagates.

`null`, `{}`, a string, a `Uint8Array`, a `Set`, and a generator return `false`. Either side not being an array returns `false`. A non-function `equals` returns `false`. Different lengths return `false`. The inputs are not mutated.
