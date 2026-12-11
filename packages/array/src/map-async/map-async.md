# `mapAsync`

Maps every item and preserves input order.

## Import

```ts
import { mapAsync } from "@sgx4u/array/async";
```

## Signature

```ts
function mapAsync<Item, Result>(
    mapAsyncArguments: MapAsyncArgumentsType<Item, Result>,
): Promise<Result[]>;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to map.

### `mapper`

- **Type:** `( item: Item, index: number, array: readonly Item[], ) => Result | Promise<Result>`
- **Required:** yes
- **Default:**
- **Meaning:** `(item, index, array) => result or promise`.

### `concurrency`

- **Type:** `number`
- **Required:** no
- **Default:** `Infinity`
- **Meaning:** Maximum calls in flight. A positive integer or `Infinity`. Defaults to `Infinity`.

### `signal`

- **Type:** `AbortSignal`
- **Required:** no
- **Default:** No signal. The call is not aborted.
- **Meaning:** An abort rejects with `signal.reason` at once, and no item starts after it. Calls already in flight are not cancelled, and their results are dropped. An already-aborted signal rejects with `signal.reason`. A value that is not an `AbortSignal` rejects with `TypeError`.

### `stopOnError`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** When `true` (the default), the first failure rejects the promise. When `false`, failures are collected and the promise rejects with `AggregateError`.

## Examples

```ts
await mapAsync({
    array: [1, 2, 3],
    mapper: async (item) => item * 2,
});
// [2, 4, 6]

await mapAsync({
    array: [1, 2, 3, 4, 5, 6],
    concurrency: 2,
    mapper: async (item) => item,
});
```

## Edge cases

The returned promise rejects when `array` is not an array, when `mapper` is not a function, when `concurrency` is unusable, or when `signal` aborts before every item settles. An abort rejects with `signal.reason`. It does not resolve `undefined` for those cases. `stopOnError` defaults to `true`, so the first mapper failure rejects the promise with that failure.

At most `concurrency` mapper calls are in flight. The default concurrency is `Infinity`.

When the arguments are a bare array instead of an object, or `array` is not an array, the promise rejects with `TypeError`. When `mapper` is not a function, the promise rejects with `TypeError`. When `concurrency` is not a positive integer or `Infinity`, the promise rejects with `TypeError` or `RangeError`. When `stopOnError` is not a boolean, the promise rejects with `TypeError`. When `signal` is already aborted, or aborts before every item settles, the promise rejects with `signal.reason`. When `stopOnError: true` and a mapper throws, the promise rejects with that error. When `stopOnError: false` and a mapper throws, the promise rejects with `AggregateError` after the other items settle. With `concurrency: 1`, mapper calls start one at a time, in input order. For an empty array, the promise resolves to `[]`. `mapper`, `concurrency`, `stopOnError`, and `signal` are checked before `array`, so a bad option rejects even when `array` is missing.

The input array is not mutated. The result is a new array.
