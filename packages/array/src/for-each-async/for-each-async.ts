import type { ForEachAsyncArgumentsType } from "./for-each-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Visits every item, running at most `concurrency` visitor calls at once.
 *
 * The promise resolves to `undefined` once every visit has finished, and the
 * visitor result is ignored. An empty array resolves at once.
 *
 * With `stopOnError` true, the first failure rejects with that failure. The
 * input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and any visitor call fails; its `errors` are those failures in input order.
 * @throws The value of `signal.reason`, when `signal` is already aborted or aborts before every item settles. No queued item starts after the abort, and a call already started runs to its end with its result dropped.
 * @example
 * await forEachAsync({ array: [1, 2], visitor: async (item) => { await save(item); } }) // undefined
 * @see {@link mapAsync} Collects what each call returns.
 */
export async function forEachAsync<Item>({
    array,
    visitor,
    concurrency,
    signal,
    stopOnError = true,
}: ForEachAsyncArgumentsType<Item>): Promise<void> {
    const outcomes = await runPool({
        functionName: "forEachAsync",
        array,
        worker: visitor,
        concurrency,
        signal,
        stopOnError,
    });
    valuesOf({ functionName: "forEachAsync", outcomes });
}
