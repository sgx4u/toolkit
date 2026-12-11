# `concatArrays`

Concatenates arrays and returns a new array.

## Import

```ts
import { concatArrays } from "@sgx4u/array";
```

## Signature

```ts
function concatArrays<Item>(arrays: readonly (readonly Item[])[]): Item[];
function concatArrays<Item>(
    concatArraysArguments: ConcatArraysArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `arrays`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** Arrays to concatenate. Every slot must be an array. A bare list of arrays is the same as `{ arrays }`.

## Examples

```ts
concatArrays({ arrays: [[1], [2, 3]] });
// [1, 2, 3]
concatArrays([[1], [2, 3]]);
// [1, 2, 3]
concatArrays({ arrays: [[1], [], [2]] });
// [1, 2]
concatArrays({ arrays: [] });
// []
```

## Edge cases

An empty array adds no items.

`null`, a string, or another non-object returns `undefined`. An empty list returns `[]`. A slot that is not an array, including `{}`, a typed array, a `Set`, or a generator, returns `undefined`. A hole becomes `undefined`. Item references are preserved. The inputs are not mutated.
