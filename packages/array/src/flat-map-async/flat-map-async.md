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
- **Meaning:** Aborts before new work starts. Work already in flight is not cancelled. An abort rejects with `signal.reason`. A value that is not an `AbortSignal` rejects with `TypeError`.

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

When a mapper returns a non-array, the result is That value is one item. When a mapper returns an array, the result is Flattened one level. When `array` is not an array, the result is Rejects with `TypeError`. When `mapper` is not a function, the result is Rejects with `TypeError`. When `concurrency` is unusable, the result is Rejects with `TypeError` or `RangeError`. When `stopOnError: false` and a mapper throws, the result is Rejects with `AggregateError` after the other items settle. When `signal` is already aborted, or aborts before every item settles, the result is Rejects with `signal.reason`.

The input is not mutated. The result is a new array.
