# `hasAtLeast`

Reports whether an array has at least `count` items.

## Import

```ts
import { hasAtLeast, type HasAtLeastArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function hasAtLeast(hasAtLeastArguments: HasAtLeastArgumentsType): boolean;
```

## Parameters

### `array`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** The value whose length is compared. A non-array makes the result `false`.

### `count`

- **Type:** `unknown`
- **Required:** yes
- **Default:**
- **Meaning:** The minimum length. A value that is not a finite number makes the result `false`.

## Examples

```ts
hasAtLeast({ array: [1, 2, 3], count: 2 });
// true
hasAtLeast({ array: [], count: 0 });
// true
hasAtLeast({ array: [1], count: 2 });
// false
hasAtLeast({ array: [1, 2], count: Number.NaN });
// false
```

## Edge cases

A negative finite `count` is allowed. Every array is at least that long, including an empty array.

Reports whether an array contains at least `count` items. The comparison is `array.length >= count`. The array is not mutated. A non-array, a non-finite `count`, and a non-object argument all return `false`.

For `{ array: [], count: 0 }`, the result is `true`. For `{ array: [], count: -1 }`, the result is `true`. For `{ array: [1, 2], count: 1.5 }`, the result is `true`. For `{ array: [1], count: 1.5 }`, the result is `false`. For `{ array: [1], count: NaN }` or `Infinity`, the result is `false`. For `{ array: [1], count: "2" }` or a missing `count`, the result is `false`. For `null`, `{}`, or `"text"`, the result is `false`. For `new Uint8Array([1])`, `new Set([1])`, or a generator, the result is `false`.

Bad input does not throw. An error thrown by a getter or proxy on the value propagates.
