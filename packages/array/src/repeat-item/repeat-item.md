# `repeatItem`

Returns `count` copies of the same item reference.

## Import

```ts
import { repeatItem } from "@sgx4u/array";
```

## Signature

```ts
function repeatItem<Item>(
    repeatItemArguments: RepeatItemArgumentsType<Item>,
): Item[];
```

## Parameters

### `item`

- **Type:** `Item`
- **Required:** yes
- **Default:**
- **Meaning:** Value stored in every slot. The same reference is reused.

### `count`

- **Type:** `number`
- **Required:** yes
- **Default:**
- **Meaning:** How many copies to store. Must be a finite integer greater than or equal to `0`.

## Examples

```ts
repeatItem({ item: "a", count: 3 });
// ["a", "a", "a"]
repeatItem({ item: 1, count: 0 });
// []
```

## Edge cases

Objects are not cloned. The function never returns `undefined`. `count` of `0` returns `[]`.

`count` of `0` returns `[]`. `null`, `{}`, a string, a typed array, or a `Set` throws `TypeError` because `count` is missing or the argument is not an arguments object. A negative, fractional, or non-finite `count` throws `RangeError`. The whole result is built at once, so a result of more than 1,000,000 items throws `RangeError` before anything is built. Every slot is the same reference. The result is a new array.
