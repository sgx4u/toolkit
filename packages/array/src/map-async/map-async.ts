import type { MapAsyncArgumentsType } from "./map-async.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import {
    fulfilledValues,
    prepareAsyncWork,
    runInPool,
} from "../utils/async-pool.util.js";

/**
 * Maps every item and preserves input order.
 *
 * At most `concurrency` mapper calls are in flight. `Infinity` is the default.
 * The returned promise rejects when the arguments are a bare array, when
 * `array` is not an array, when `mapper` is not a function, when `concurrency`
 * is unusable, when `stopOnError` is not a boolean, when `signal` is not an
 * `AbortSignal`, or when `signal` aborts before every item settles. An abort
 * rejects with `signal.reason`. `stopOnError` defaults to true, so the first
 * mapper failure rejects the promise with that failure.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `mapper` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and at least one mapper fails.
 */
export async function mapAsync<Item, Result>(
    mapAsyncArguments: MapAsyncArgumentsType<Item, Result>,
): Promise<Result[]> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "mapAsync",
        input: mapAsyncArguments,
        array: mapAsyncArguments?.array,
        workerName: "mapper",
        worker: mapAsyncArguments?.mapper,
        options: asyncOptions(mapAsyncArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    const outcomes = await runInPool({
        items,
        work,
        worker: mapAsyncArguments.mapper,
    });
    return fulfilledValues(outcomes);
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    mapAsyncArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (mapAsyncArguments === null || mapAsyncArguments === undefined)
        return options;
    if (mapAsyncArguments.concurrency !== undefined) {
        options.concurrency = mapAsyncArguments.concurrency;
    }

    if (mapAsyncArguments.signal !== undefined) {
        options.signal = mapAsyncArguments.signal;
    }

    if (mapAsyncArguments.stopOnError !== undefined) {
        options.stopOnError = mapAsyncArguments.stopOnError;
    }

    return options;
}
