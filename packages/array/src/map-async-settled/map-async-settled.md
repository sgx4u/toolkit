# `mapAsyncSettled`

Maps every item and returns a settled outcome for each one.

## Import

```ts
import { mapAsyncSettled } from "@sgx4u/array/async";
```

## Signature

```ts
function mapAsyncSettled<Item, Result>(
    mapAsyncSettledArguments: MapAsyncSettledArgumentsType<Item, Result>,
): Promise<PromiseSettledResult<Result>[]>;
```

A fulfilled outcome is `{ status: "fulfilled", value }`. A rejected outcome is `{ status: "rejected", reason }`.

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
- **Meaning:** `(item, index, array) => result or promise`. Failures are captured.

### `concurrency`

- **Type:** `number`
- **Required:** no
- **Default:** `Infinity`
- **Meaning:** Maximum calls in flight. Defaults to `Infinity`.

### `signal`

- **Type:** `AbortSignal`
- **Required:** no
- **Default:** No signal. The call is not aborted.
- **Meaning:** An abort rejects with `signal.reason` at once, and no item starts after it. Calls already in flight are not cancelled, and their results are dropped. An abort still rejects the promise. A value that is not an `AbortSignal` rejects with `TypeError`.

### `stopOnError`

- **Type:** `boolean`
- **Required:** no
- **Default:** `true`
- **Meaning:** Accepted, but mapper failures are captured either way.

## Examples

```ts
await mapAsyncSettled({
    array: [1, 2],
    mapper: async (item) => {
        if (item === 2) {
            throw new Error("nope");
        }
        return item;
    },
});
// [
//   { status: "fulfilled", value: 1 },
//   { status: "rejected", reason: Error("nope") },
// ]
```

## Edge cases

The promise still rejects when `array` is not an array, when `mapper` is not a function, when `concurrency` is unusable, or when `signal` aborts before every item settles. An abort rejects with `signal.reason`. Work already in flight is not cancelled.

Maps every item and returns a settled outcome for each one, in input order. A mapper failure becomes `{ status: "rejected", reason }`. It does not reject the returned promise.

When a mapper throws, that slot is `{ status: "rejected", reason }` and the promise still resolves. When the arguments are a bare array instead of an object, or `array` is not an array, the promise rejects with `TypeError`. When `mapper` is not a function, the promise rejects with `TypeError`. When `concurrency` is unusable, the promise rejects with `TypeError` or `RangeError`. When `stopOnError` is not a boolean, the promise rejects with `TypeError`. When `signal` is already aborted, or aborts before every item settles, the promise rejects with `signal.reason`. For an empty array, the promise resolves to `[]`. `mapper`, `concurrency`, `stopOnError`, and `signal` are checked before `array`, so a bad option rejects even when `array` is missing.

The input array is not mutated. The result is a new array.
