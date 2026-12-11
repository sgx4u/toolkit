# `getCartesianProduct`

Returns every tuple from the cartesian product of the arrays.

## Import

```ts
import { getCartesianProduct } from "@sgx4u/array/combinatorics";
```

## Signature

```ts
function getCartesianProduct<Item>(
    arrays: readonly (readonly Item[])[],
): Item[][] | undefined;
function getCartesianProduct<Item>(
    getCartesianProductArguments: GetCartesianProductArgumentsType<Item>,
): Item[][] | undefined;
```

## Parameters

### `arrays`

- **Type:** `readonly (readonly Item[])[]`
- **Required:** yes
- **Default:**
- **Meaning:** The arrays to combine. A bare list of arrays is the same as `{ arrays }`.

## Examples

```ts
getCartesianProduct({
    arrays: [
        [1, 2],
        ["a", "b"],
    ],
});
// [[1, "a"], [1, "b"], [2, "a"], [2, "b"]]

getCartesianProduct([[true, false], [0]]);
// [[true, 0], [false, 0]]
```

## Edge cases

The product of `n` arrays whose lengths are `a`, `b`, and so on has `a * b * ...` tuples. An empty list, or any empty array, produces no tuples.

The last array varies fastest. Each tuple is a new array.

When `arrays` is `[]`, the result is `[]`. When any input array is empty, the result is `[]`. When `arrays` is not an array, or a slot is not an array, the result is `undefined`. The whole result is built at once, so a product of more than 1,000,000 tuples, or of more than 10,000,000 items across them, throws `RangeError` before anything is built.

The inputs are not mutated.
