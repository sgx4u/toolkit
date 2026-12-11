# `reduceAsync`

Reduces the array from left to right, waiting for each step.

## Import

```ts
import { reduceAsync } from "@sgx4u/array/async";
```

## Signature

```ts
function reduceAsync<Item, Result>(
    reduceAsyncArguments: ReduceAsyncArgumentsType<Item, Result>,
): Promise<Result>;
```

## Parameters

### `array`

- **Type:** `readonly Item[]`
- **Required:** yes
- **Default:**
- **Meaning:** Items to reduce.

### `reducer`

- **Type:** `( accumulator: Result, item: Item, index: number, array: readonly Item[], ) => Result | Promise<Result>`
- **Required:** yes
- **Default:**
- **Meaning:** `(accumulator, item, index, array) => next accumulator or promise`.

### `initialValue`

- **Type:** `Result`
- **Required:** yes
- **Default:**
- **Meaning:** Required starting accumulator. It may be `undefined`; only a missing field rejects.

### `signal`

- **Type:** `AbortSignal`
- **Required:** no
- **Default:** No signal. The call is not aborted.
- **Meaning:** An abort rejects with `signal.reason` at once, even while a step is pending. No step starts after the abort, and a running step is not cancelled. A value that is not an `AbortSignal` rejects with `TypeError`.

## Examples

```ts
await reduceAsync({
    array: [1, 2, 3],
    initialValue: 0,
    reducer: async (total, item) => total + item,
});
// 6

await reduceAsync({
    array: [],
    initialValue: 4,
    reducer: async (total) => total,
});
// 4
```

## Edge cases

`initialValue` is always required, though an explicit `undefined` is accepted. An empty array resolves to that value. An aborted signal rejects with `signal.reason`, before the start or as soon as it aborts during a step.

Reduces the array from left to right. Each step waits for the previous step, so steps never run at the same time.

For an empty array, the promise resolves to `initialValue`. When the arguments are a bare array instead of an object, or `array` is not an array, the promise rejects with `TypeError`. When `reducer` is not a function, the promise rejects with `TypeError`. When `initialValue` is missing, the promise rejects with `TypeError`: `reduceAsync: expected "initialValue" to be provided, but received undefined.`. When `signal` is already aborted, including on an empty array, the promise rejects with `signal.reason`. When `signal` aborts during a step, the promise rejects with `signal.reason` at once. `reducer`, `initialValue`, and `signal` are checked before `array`, so a bad option rejects even when `array` is missing.

The input array is not mutated.
