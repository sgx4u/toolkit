import type { ForEachAsyncArgumentsType } from "./for-each-async.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import { prepareAsyncWork, runInPool } from "../utils/async-pool.util.js";

/**
 * Visits every item.
 *
 * The promise resolves to `undefined`. It rejects when the arguments are a bare
 * array, when `array` is not an array, when `visitor` is not a function, when
 * `concurrency` is unusable, when `stopOnError` is not a boolean, when `signal`
 * is not an `AbortSignal`, or when `signal` aborts before every item settles.
 * An abort rejects with `signal.reason`. `stopOnError` defaults to true, so the
 * first visitor failure rejects the promise with that failure.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `visitor` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and at least one visitor fails.
 */
export async function forEachAsync<Item>(
    forEachAsyncArguments: ForEachAsyncArgumentsType<Item>,
): Promise<void> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "forEachAsync",
        input: forEachAsyncArguments,
        array: forEachAsyncArguments?.array,
        workerName: "visitor",
        worker: forEachAsyncArguments?.visitor,
        options: asyncOptions(forEachAsyncArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    await runInPool({ items, work, worker: forEachAsyncArguments.visitor });
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    forEachAsyncArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (forEachAsyncArguments === null || forEachAsyncArguments === undefined)
        return options;
    if (forEachAsyncArguments.concurrency !== undefined) {
        options.concurrency = forEachAsyncArguments.concurrency;
    }

    if (forEachAsyncArguments.signal !== undefined) {
        options.signal = forEachAsyncArguments.signal;
    }

    if (forEachAsyncArguments.stopOnError !== undefined) {
        options.stopOnError = forEachAsyncArguments.stopOnError;
    }

    return options;
}
