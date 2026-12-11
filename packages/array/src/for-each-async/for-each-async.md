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
- **Meaning:** An abort rejects with `signal.reason` at once, and no item starts after it. Calls already in flight are not cancelled, and their results are dropped. A value that is not an `AbortSignal` rejects with `TypeError`.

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

For an empty array, the promise resolves to `undefined`. When the arguments are a bare array instead of an object, or `array` is not an array, the promise rejects with `TypeError`. When `visitor` is not a function, the promise rejects with `TypeError`. When `concurrency` is unusable, the promise rejects with `TypeError` or `RangeError`. When `stopOnError` is not a boolean, the promise rejects with `TypeError`. When `stopOnError: false` and a visitor throws, the promise rejects with `AggregateError` after the other items settle. When `signal` is already aborted, or aborts before every item settles, the promise rejects with `signal.reason`. `visitor`, `concurrency`, `stopOnError`, and `signal` are checked before `array`, so a bad option rejects even when `array` is missing.

The input array is not mutated.
