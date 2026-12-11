import type { FilterAsyncArgumentsType } from "./filter-async.type.js";
import type { AsyncWorkOptionsType } from "../utils/async-pool.util.js";
import { prepareAsyncWork, runInPool } from "../utils/async-pool.util.js";

/**
 * Keeps the items whose predicate returns a truthy value, in input order.
 *
 * A truthy predicate result counts as a match, as in `Array#filter` and
 * the synchronous helpers of this package.
 *
 * The returned promise rejects when the arguments are a bare array, when
 * `array` is not an array, when `predicate` is not a function, when
 * `concurrency` is unusable, when `stopOnError` is not a boolean, when `signal`
 * is not an `AbortSignal`, or when `signal` aborts before every item settles.
 * An abort rejects with `signal.reason`. `stopOnError` defaults to true, so the
 * first predicate failure rejects the promise with that failure.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `predicate` is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and at least one predicate fails.
 */
export async function filterAsync<Item>(
    filterAsyncArguments: FilterAsyncArgumentsType<Item>,
): Promise<Item[]> {
    const { items, work } = prepareAsyncWork<Item>({
        functionName: "filterAsync",
        input: filterAsyncArguments,
        array: filterAsyncArguments?.array,
        workerName: "predicate",
        worker: filterAsyncArguments?.predicate,
        options: asyncOptions(filterAsyncArguments),
    });
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    const outcomes = await runInPool({
        items,
        work,
        worker: filterAsyncArguments.predicate,
    });
    const kept: Item[] = [];
    for (let index = 0; index < items.length; index += 1) {
        const outcome = outcomes[index];
        if (outcome?.status === "fulfilled" && outcome.value) {
            kept.push(items[index] as Item);
        }
    }

    return kept;
}

/**
 * @returns Options with the omitted fields left absent.
 */
function asyncOptions(
    filterAsyncArguments:
        | {
              concurrency?: unknown;
              signal?: AbortSignal;
              stopOnError?: unknown;
          }
        | null
        | undefined,
): AsyncWorkOptionsType {
    const options: AsyncWorkOptionsType = {};
    if (filterAsyncArguments === null || filterAsyncArguments === undefined)
        return options;
    if (filterAsyncArguments.concurrency !== undefined) {
        options.concurrency = filterAsyncArguments.concurrency;
    }

    if (filterAsyncArguments.signal !== undefined) {
        options.signal = filterAsyncArguments.signal;
    }

    if (filterAsyncArguments.stopOnError !== undefined) {
        options.stopOnError = filterAsyncArguments.stopOnError;
    }

    return options;
}
