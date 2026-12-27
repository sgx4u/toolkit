import type { FlatMapAsyncArgumentsType } from "./flat-map-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Maps every item and flattens the results one level, in input order.
 *
 * A non-array result is one item. An array result contributes its elements and
 * is not flattened further, and an empty array contributes nothing. The result
 * is in input order, whatever order the calls finish in. An empty array
 * resolves to `[]`.
 *
 * With `stopOnError` true, the first failure rejects with that failure. The
 * input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and any mapper call fails; its `errors` are those failures in input order.
 * @throws The value of `signal.reason`, when `signal` is already aborted or aborts before every item settles. No queued item starts after the abort, and a call already started runs to its end with its result dropped.
 * @example
 * await flatMapAsync({ array: [1, 2], mapper: async (item) => [item, item] }) // [1, 1, 2, 2]
 * await flatMapAsync({ array: [1, 2], mapper: async (item) => item }) // [1, 2]
 * @see {@link mapAsync} Keeps one result per item without flattening.
 */
export async function flatMapAsync<Item, Result>({
    array,
    mapper,
    concurrency,
    signal,
    stopOnError = true,
}: FlatMapAsyncArgumentsType<Item, Result>): Promise<Result[]> {
    const outcomes = await runPool({
        functionName: "flatMapAsync",
        array,
        worker: mapper,
        concurrency,
        signal,
        stopOnError,
    });

    return valuesOf({
        functionName: "flatMapAsync",
        outcomes,
    }).flat() as Result[];
}
