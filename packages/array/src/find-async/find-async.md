# `findAsync`

Returns the first item whose predicate returns a truthy value, in input order.

## Import

```ts
import { findAsync } from "@sgx4u/array/async";
```

## Signature

```ts
function findAsync<Item>(
    findAsyncArguments: FindAsyncArgumentsType<Item>,
): Promise<Item | undefined>;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to test.

### `predicate`

- **Type:** `( item: Item, index: number, array: readonly Item[], ) => boolean | Promise<boolean>`
- **Required:** yes
- **Default:**
- **Meaning:** `(item, index, array) => boolean or promise`.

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
- **Meaning:** Defaults to `true`.

## Examples

```ts
await findAsync({
    array: ["a", "bb"],
    predicate: async (item) => item.length > 1,
});
// "bb"
```

## Edge cases

A truthy predicate result counts as a match, as in `Array#find` and the synchronous helpers of this package. The returned promise rejects when `array` is not an array, when `predicate` is not a function, when `concurrency` is unusable, or when `signal` aborts before every item settles. An abort rejects with `signal.reason`. `stopOnError` defaults to `true`, so the first predicate failure rejects the promise with that failure.

A later predicate may finish first. The result is still the earliest match. Unlike `Array#find`, a match does not stop the remaining predicates. Every item is visited unless the run is aborted or a predicate fails while `stopOnError` is `true`.

When nothing matches, or the array is empty, the result is `undefined`. When a later match finishes first, the earlier input item is still returned. When the arguments are a bare array instead of an object, or `array` is not an array, the promise rejects with `TypeError`. When `predicate` is not a function, the promise rejects with `TypeError`. When `stopOnError: true` and a predicate throws, the promise rejects with that error. When `concurrency` is unusable, the promise rejects with `TypeError` or `RangeError`. When `stopOnError` is not a boolean, the promise rejects with `TypeError`. When `stopOnError: false` and a predicate throws, the promise rejects with `AggregateError` after the other items settle. When `signal` is already aborted, or aborts before every item settles, the promise rejects with `signal.reason`. `predicate`, `concurrency`, `stopOnError`, and `signal` are checked before `array`, so a bad option rejects even when `array` is missing.

The input is not mutated.
