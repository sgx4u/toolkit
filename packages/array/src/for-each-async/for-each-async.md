# `forEachAsync`

Visits every item.

## Import

```ts
import { forEachAsync } from "@sgx4u/array/async";
```

## Signature

```ts
function forEachAsync<Item>(
    forEachAsyncArguments: ForEachAsyncArgumentsType<Item>,
): Promise<void>;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to visit.

### `visitor`

- **Type:** `( item: Item, index: number, array: readonly Item[], ) => unknown | Promise<unknown>`
- **Required:** yes
- **Default:**
- **Meaning:** `(item, index, array) => ignored result or promise`.

### `concurrency`

- **Type:** `number`
- **Required:** no
- **Default:** `Infinity`
- **Meaning:** Maximum visits in flight. Defaults to `Infinity`.

### `signal`

- **Type:** `AbortSignal`
- **Required:** no
- **Default:** No signal. The call is not aborted.
- **Meaning:** Aborts before new work starts. Work already in flight is not cancelled. An abort rejects with `signal.reason`. A value that is not an `AbortSignal` rejects with `TypeError`.

### `stopOnError`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Defaults to `true`. `false` rejects with `AggregateError` after every visit settles.

## Examples

```ts
const seen: number[] = [];
await forEachAsync({
    array: [1, 2, 3],
    visitor: async (item) => {
        seen.push(item);
    },
});
```

## Edge cases

The returned promise rejects when `array` is not an array, when `visitor` is not a function, when `concurrency` is unusable, or when `signal` aborts before every item settles. An abort rejects with `signal.reason`. `stopOnError` defaults to `true`, so the first visitor failure rejects the promise with that failure.

The promise resolves to `undefined`.

When an empty array, the result is Resolves to `undefined`. When `array` is not an array, the result is Rejects with `TypeError`. When `visitor` is not a function, the result is Rejects with `TypeError`. When `concurrency` is unusable, the result is Rejects with `TypeError` or `RangeError`. When `stopOnError: false` and a visitor throws, the result is Rejects with `AggregateError` after the other items settle. When `signal` is already aborted, or aborts before every item settles, the result is Rejects with `signal.reason`.

The input array is not mutated.
