import type { FlatMapAsyncArgumentsType } from "./flat-map-async.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import {
    fulfilledValues,
    prepareAsyncWork,
    runInPool,
} from "../utils/async-pool.util.js";

/**
 * Maps every item and flattens the results one level.
 *
 * A non-array result is one item. An array result contributes its elements and
 * is not flattened further. The returned promise rejects when the arguments are
 * a bare array, when `array` is not an array, when `mapper` is not a function,
 * when `concurrency` is unusable, when `stopOnError` is not a boolean, when
 * `signal` is not an `AbortSignal`, or when `signal` aborts before every item
 * settles. An abort rejects with `signal.reason`. `stopOnError` defaults to
 * true, so the first mapper failure rejects the promise with that failure.
 * Order matches the input.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `mapper` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and at least one mapper fails.
 */
export async function flatMapAsync<Item, Result>(
    flatMapAsyncArguments: FlatMapAsyncArgumentsType<Item, Result>,
): Promise<Result[]> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "flatMapAsync",
        input: flatMapAsyncArguments,
        array: flatMapAsyncArguments?.array,
        workerName: "mapper",
        worker: flatMapAsyncArguments?.mapper,
        options: asyncOptions(flatMapAsyncArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    const outcomes = await runInPool({
        items,
        work,
        worker: flatMapAsyncArguments.mapper,
    });
    return flattenOne(fulfilledValues(outcomes));
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    flatMapAsyncArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (flatMapAsyncArguments === null || flatMapAsyncArguments === undefined)
        return options;
    if (flatMapAsyncArguments.concurrency !== undefined) {
        options.concurrency = flatMapAsyncArguments.concurrency;
    }

    if (flatMapAsyncArguments.signal !== undefined) {
        options.signal = flatMapAsyncArguments.signal;
    }

    if (flatMapAsyncArguments.stopOnError !== undefined) {
        options.stopOnError = flatMapAsyncArguments.stopOnError;
    }

    return options;
}

function flattenOne<Result>(
    values: readonly (Result | readonly Result[])[],
): Result[] {
    const flattened: Result[] = [];
    for (const value of values) {
        if (Array.isArray(value)) {
            for (let index = 0; index < value.length; index += 1) {
                flattened.push(value[index] as Result);
            }
            continue;
        }

        flattened.push(value as Result);
    }

    return flattened;
}
