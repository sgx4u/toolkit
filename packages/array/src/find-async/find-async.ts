import type { FindAsyncArgumentsType } from "./find-async.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import {
    fulfilledValues,
    prepareAsyncWork,
    runInPool,
} from "../utils/async-pool.util.js";

/**
 * Returns the first item whose predicate returns a truthy value, in input order.
 *
 * A truthy predicate result counts as a match, as in `Array#find` and
 * the synchronous helpers of this package.
 *
 * Later predicates may finish first. The result is still the earliest match.
 * Unlike `Array#find`, a match does not stop the remaining predicates. Every
 * item is visited unless the run is aborted or a predicate fails while
 * `stopOnError` is true. The returned promise rejects when the arguments are a
 * bare array, when `array` is not an array, when `predicate` is not a function,
 * when `concurrency` is unusable, when `stopOnError` is not a boolean, when
 * `signal` is not an `AbortSignal`, or when `signal` aborts before every item
 * settles. An abort rejects with `signal.reason`. `stopOnError` defaults to
 * true, so the first predicate failure rejects the promise with that failure.
 *
 * @returns The first match, or `undefined` when none match.
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `predicate` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and at least one predicate fails.
 */
export async function findAsync<Item>(
    findAsyncArguments: FindAsyncArgumentsType<Item>,
): Promise<Item | undefined> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "findAsync",
        input: findAsyncArguments,
        array: findAsyncArguments?.array,
        workerName: "predicate",
        worker: findAsyncArguments?.predicate,
        options: asyncOptions(findAsyncArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    // Each worker returns the item it tested, so an item the predicate
    // replaces or removes later is never read back from the array.
    const { predicate } = findAsyncArguments;
    const outcomes = await runInPool({
        items,
        work,
        worker: async (item: Item, index: number, array: readonly Item[]) =>
            (await predicate(item, index, array)) ? { item } : undefined,
    });
    for (const match of fulfilledValues(outcomes)) {
        if (match) return match.item;
    }

    return undefined;
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    findAsyncArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (findAsyncArguments === null || findAsyncArguments === undefined)
        return options;
    if (findAsyncArguments.concurrency !== undefined) {
        options.concurrency = findAsyncArguments.concurrency;
    }

    if (findAsyncArguments.signal !== undefined) {
        options.signal = findAsyncArguments.signal;
    }

    if (findAsyncArguments.stopOnError !== undefined) {
        options.stopOnError = findAsyncArguments.stopOnError;
    }

    return options;
}
