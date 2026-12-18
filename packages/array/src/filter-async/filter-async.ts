import type { FilterAsyncArgumentsType } from "./filter-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Keeps the items whose predicate returns a truthy value, in input order.
 *
 * The result holds the matching items in input order, whatever order the
 * predicate calls finish in. An empty array resolves to `[]`, and the result is
 * always a new array.
 *
 * With `stopOnError` true, the first failure rejects with that failure. The
 * input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and any predicate call fails; its `errors` are those failures in input order.
 * @throws The value of `signal.reason`, when `signal` is already aborted or aborts before every item settles. No queued item starts after the abort, and a call already started runs to its end with its result dropped.
 * @decision The result is built from the array as it is when the predicates have settled.
 * @example
 * await filterAsync({ array: [1, 2, 3, 4], predicate: async (item) => item % 2 === 0 }) // [2, 4]
 * @see {@link findAsync} Returns only the first match.
 * @see {@link someAsync} Reports whether any item matches.
 */
export async function filterAsync<Item>({
    array,
    predicate,
    concurrency,
    signal,
    stopOnError = true,
}: FilterAsyncArgumentsType<Item>): Promise<Item[]> {
    const outcomes = await runPool({
        functionName: "filterAsync",
        array,
        worker: async (item: Item, index: number, source: readonly Item[]) =>
            Boolean(await predicate(item, index, source)),
        concurrency,
        signal,
        stopOnError,
    });

    const matches = valuesOf({ functionName: "filterAsync", outcomes });

    return array.filter((_, index) => matches[index]);
}
