# `getLast`

Returns the last item of an array.

## Import

```ts
import { getLast, type GetLastArgumentsType } from "@sgx4u/array";
```

## Signature

```ts
function getLast<Item>(array: readonly Item[]): Item | undefined;
function getLast<Item, DefaultValue>(
    getLastArguments: GetLastArgumentsType<Item, DefaultValue> & {
        defaultValue: DefaultValue;
    },
): Item | DefaultValue;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** The array to read. A non-array returns `undefined`.

### `defaultValue`

- **Type:** `DefaultValue | undefined`
- **Required:** no
- **Default:** undefined
- **Meaning:** Returned when `array` is empty, including `0`. Omitted means `undefined`.

## Examples

```ts
getLast([1, 2, 3]);
// 3
getLast([]);
// undefined
getLast({ array: [], defaultValue: 0 });
// 0
getLast({ array: [1, 0], defaultValue: 5 });
// 0
```

## Edge cases

Pass a bare array, or `{ array, defaultValue }`. An empty array returns `defaultValue` when that property is present, including `0` and `false`. When the property is absent, an empty array returns `undefined`. A hole in the last position is an item, so it returns `undefined` instead of `defaultValue`. The array is not mutated.

For `[]` or `{ array: [] }`, the result is `undefined`. For `{ array: [], defaultValue: 0 }`, the result is `0`. For `{ array: [], defaultValue: false }`, the result is `false`. For a hole in the last position, the result is `undefined`, not `defaultValue`. For `[1]`, the result is `1`. For `null`, `{}`, or `"text"`, the result is `undefined`. For `new Uint8Array([1])`, `new Set([1])`, or a generator, the result is `undefined`.

Bad input does not throw. An error thrown by a getter or proxy on the value propagates.
