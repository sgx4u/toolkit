# `interleave`

Reads arrays in round-robin order and returns a new array.

## Import

```ts
import { interleave } from "@sgx4u/array";
```

## Signature

```ts
function interleave<Item>(arrays: readonly (readonly Item[])[]): Item[];
function interleave<Item>(
    interleaveArguments: InterleaveArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `arrays`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** Arrays to read. Every slot must be an array. A bare list of arrays is the same as `{ arrays }`.

## Examples

```ts
interleave({ arrays: [[1, 2, 3], [4], [5, 6]] });
// [1, 4, 5, 2, 6, 3]
interleave([[1, 2], [3]]);
// [1, 3, 2]
interleave({ arrays: [[], [1, 2]] });
// [1, 2]
interleave({ arrays: [] });
// []
```

## Edge cases

The first pass takes index `0` from each array that has one, the next pass takes index `1`, and so on. An exhausted array is skipped.

`null`, a string, or another non-object returns `undefined`. An empty list returns `[]`. A slot that is not an array, including `{}`, a typed array, a `Set`, or a generator, returns `undefined`. A hole is copied as `undefined`. The inputs are not mutated. The result is a new array.
