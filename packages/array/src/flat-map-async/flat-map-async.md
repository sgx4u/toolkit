# `flatMapAsync`

Maps every item and flattens the results one level.

## Import

```ts
import { flatMapAsync } from "@sgx4u/array/async";
```

## Signature

```ts
function flatMapAsync<Item, Result>(
    flatMapAsyncArguments: FlatMapAsyncArgumentsType<Item, Result>,
): Promise<Result[]>;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to map.

### `mapper`

- **Type:** `( item: Item, index: number, array: readonly Item[], ) => Result | readonly Result[] | Promise<Result | readonly Result[]>`
- **Required:** yes
- **Default:**
- **Meaning:** Returns a result, an array of results, or a promise of either.

### `concurrency`

- **Type:** `number`
- **Required:** no
- **Default:** `Infinity`
- **Meaning:** Maximum calls in flight. Defaults to `Infinity`.

### `signal`

- **Type:** `AbortSignal`
- **Required:** no
- **Default:** No signal. The call is not aborted.
- **Meaning:** An abort rejects with `signal.reason` at once, and no item starts after it. Calls already in flight are not cancelled, and their results are dropped. A value that is not an `AbortSignal` rejects with `TypeError`.

### `stopOnError`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Defaults to `true`. `false` rejects with `AggregateError` after every item settles.

## Examples

```ts
await flatMapAsync({
    array: [1, 2],
    mapper: async (item) => (item === 1 ? [item, item] : item),
});
// [1, 1, 2]
```

## Edge cases

The returned promise rejects when `array` is not an array, when `mapper` is not a function, when `concurrency` is unusable, or when `signal` aborts before every item settles. An abort rejects with `signal.reason`. `stopOnError` defaults to `true`, so the first mapper failure rejects the promise with that failure.

A non-array result is one item. An array result contributes its elements and is not flattened further. Order matches the input.

When a mapper returns a non-array, that value is one item. When a mapper returns an array, it is flattened one level. When the arguments are a bare array instead of an object, or `array` is not an array, the promise rejects with `TypeError`. When `mapper` is not a function, the promise rejects with `TypeError`. When `concurrency` is unusable, the promise rejects with `TypeError` or `RangeError`. When `stopOnError` is not a boolean, the promise rejects with `TypeError`. When `stopOnError: false` and a mapper throws, the promise rejects with `AggregateError` after the other items settle. When `signal` is already aborted, or aborts before every item settles, the promise rejects with `signal.reason`. `mapper`, `concurrency`, `stopOnError`, and `signal` are checked before `array`, so a bad option rejects even when `array` is missing.

The input is not mutated. The result is a new array.
