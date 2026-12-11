import type { EveryAsyncArgumentsType } from "./every-async.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import { prepareAsyncWork, runInPool } from "../utils/async-pool.util.js";

/**
 * Returns true when every predicate returns a truthy value.
 *
 * A truthy predicate result counts as a match, as in `Array#every` and
 * the synchronous helpers of this package.
 *
 * An empty array resolves to `true`. Unlike `Array#every`, a falsy result does
 * not stop the remaining predicates. Every item is visited unless the run is
 * aborted or a predicate fails while `stopOnError` is true. The returned
 * promise rejects when the arguments are a bare array, when `array` is not an
 * array, when `predicate` is not a function, when `concurrency` is unusable,
 * when `stopOnError` is not a boolean, when `signal` is not an `AbortSignal`,
 * or when `signal` aborts before every item settles. An abort rejects with
 * `signal.reason`. `stopOnError` defaults to true, so the first predicate
 * failure rejects the promise with that failure.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `predicate` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and at least one predicate fails.
 */
export async function everyAsync<Item>(
    everyAsyncArguments: EveryAsyncArgumentsType<Item>,
): Promise<boolean> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "everyAsync",
        input: everyAsyncArguments,
        array: everyAsyncArguments?.array,
        workerName: "predicate",
        worker: everyAsyncArguments?.predicate,
        options: asyncOptions(everyAsyncArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    const outcomes = await runInPool({
        items,
        work,
        worker: everyAsyncArguments.predicate,
    });
    for (const outcome of outcomes) {
        if (outcome?.status !== "fulfilled" || !outcome.value) {
            return false;
        }
    }

    return true;
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    everyAsyncArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (everyAsyncArguments === null || everyAsyncArguments === undefined)
        return options;
    if (everyAsyncArguments.concurrency !== undefined) {
        options.concurrency = everyAsyncArguments.concurrency;
    }

    if (everyAsyncArguments.signal !== undefined) {
        options.signal = everyAsyncArguments.signal;
    }

    if (everyAsyncArguments.stopOnError !== undefined) {
        options.stopOnError = everyAsyncArguments.stopOnError;
    }

    return options;
}
