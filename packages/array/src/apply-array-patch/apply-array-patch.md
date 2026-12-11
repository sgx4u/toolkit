# `applyArrayPatch`

Applies a sequence patch and returns the next array.

## Import

```ts
import { applyArrayPatch, diffArraySequence } from "@sgx4u/array";
```

## Signature

```ts
function applyArrayPatch<Item>(
    applyArrayPatchArguments: ApplyArrayPatchArgumentsType<Item>,
): Item[] | undefined;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array the patch is applied to.

### `patch`

- **Type:** `readonly ArrayPatchType<Item>[]`
- **Required:** yes
- **Default:**
- **Meaning:** Runs whose `type` is `"keep"`, `"insert"`, or `"remove"` and whose `items` is an array.

### `equals`

- **Type:** `EqualsType<Item>`
- **Required:** no
- **Default:** SameValueZero
- **Meaning:** Compares a source item, as `left`, with a run item. Pass the `equals` the patch was built with.

## Examples

```ts
applyArrayPatch({
    array: [1, 2],
    patch: [
        { type: "keep", items: [1] },
        { type: "insert", items: [9] },
        { type: "remove", items: [2] },
    ],
});
// [1, 9]
```

A patch from `diffArraySequence` applied to `first` equals `second`. When the patch was built with a custom `equals`, pass the same `equals` here:

```ts
const byId = ({
    left,
    right,
}: {
    left: { id: number };
    right: { id: number };
}) => left.id === right.id;
const first = [{ id: 1 }, { id: 2 }];
const patch = diffArraySequence({
    first,
    second: [{ id: 1 }, { id: 3 }],
    equals: byId,
});
applyArrayPatch({ array: first, patch, equals: byId });
// [{ id: 1 }, { id: 3 }]
```

## Edge cases

`insert` appends the run's items and consumes nothing. `keep` requires the next source items to match the run under `equals` and copies those source items, so with a custom `equals` the result holds the source objects. `remove` skips the next source items when each is the run item itself (`Object.is`) or matches it under `equals`. A patch from `diffArraySequence` holds the removed source items themselves, so an `equals` that compares two different shapes, such as `left.id === right.key`, still applies. A keep or remove that does not match returns `undefined`. Source items left over after the patch also return `undefined`.

When `array` is not an array, the result is `undefined`. When a keep or remove run does not match the next source items, the result is `undefined`. When source items remain after the patch, the result is `undefined`. For an empty patch on an empty array, the result is `[]`. When `patch` is not an array, the function throws `TypeError`. When a run's `type` is not `"keep"`, `"insert"`, or `"remove"`, the function throws `TypeError`. When a run's `items` is not an array, the function throws `TypeError`. When `equals` is not a function, the function throws `TypeError`. An invalid `patch` or `equals` throws before the array is checked. A hole in `array` is matched as `undefined`.

Success returns a new array. Neither input is mutated.
