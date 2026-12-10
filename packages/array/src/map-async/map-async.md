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
- **Meaning:** Aborts before new work starts. Work already in flight is not cancelled. An abort rejects with `signal.reason`. An already-aborted signal rejects with `signal.reason`. A value that is not an `AbortSignal` rejects with `TypeError`.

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

When `array` is not an array, the result is Rejects with `TypeError`. When `mapper` is not a function, the result is Rejects with `TypeError`. When `concurrency` is not a positive integer or `Infinity`, the result is Rejects with `TypeError` or `RangeError`. When `signal` is already aborted, or aborts before every item settles, the result is Rejects with `signal.reason`. When `stopOnError: true` and a mapper throws, the result is Rejects with that error. When `stopOnError: false` and a mapper throws, the result is Rejects with `AggregateError` after the other items settle. When `concurrency: 1`, the result is Mapper calls start one at a time, in input order. When an empty array, the result is Resolves to `[]`.

The input array is not mutated. The result is a new array.
