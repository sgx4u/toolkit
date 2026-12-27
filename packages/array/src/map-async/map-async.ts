import type { MapAsyncArgumentsType } from "./map-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Maps every item, running at most `concurrency` mapper calls at once.
 *
 * The results are in input order, whatever order the calls finish in. An empty
 * array resolves to `[]`. With `stopOnError` true, the first failure rejects
 * the call with that failure. A signal that is already aborted, or aborts
 * before every item settles, rejects the call, and no queued item starts after
 * the abort; a call already started runs to its end and its result is dropped.
 * The input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and any mapper call fails; its `errors` are in input order.
 * @throws `signal.reason` When the signal aborts. The promise rejects with it.
 * @example
 * await mapAsync({ array: [1, 2, 3], mapper: async (item) => item * 2 }) // [2, 4, 6]
 * @see {@link mapAsyncSettled} Returns a settled entry per item instead of rejecting.
 * @see {@link forEachAsync} Visits items and returns nothing.
 */
export async function mapAsync<Item, Result>({
    array,
    mapper,
    concurrency,
    signal,
    stopOnError = true,
}: MapAsyncArgumentsType<Item, Result>): Promise<Result[]> {
    const outcomes = await runPool({
        functionName: "mapAsync",
        array,
        worker: mapper,
        concurrency,
        signal,
        stopOnError,
    });

    return valuesOf({ functionName: "mapAsync", outcomes });
}
