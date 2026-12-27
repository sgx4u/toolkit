import type { SomeAsyncArgumentsType } from "./some-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Reports whether any item's predicate returns a truthy value.
 *
 * An empty array resolves to `false`. At most `concurrency` predicate calls are
 * in flight, so the default of `Infinity` starts every item at once and saves
 * nothing. Once a predicate returns a truthy value, no queued item starts and
 * the call resolves to `true` at once. Calls already in flight are not
 * cancelled, but their results and failures are ignored, and a failure of such
 * a call never surfaces as an unhandled rejection. A signal that is already
 * aborted, or aborts before the call resolves, rejects with `signal.reason`.
 * With `stopOnError: true` the first failure before the answer is known rejects
 * with that failure. With `stopOnError: false` and no truthy result, it waits
 * for every item before it rejects. The input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`. The call rejects with it.
 * @throws The value of `signal.reason`, when `signal` is already aborted or aborts before the call resolves.
 * @throws {AggregateError} When `stopOnError` is false and a predicate call fails before the answer is known. The call rejects with it, and its `errors` are in input order.
 * @decision With `stopOnError: false`, a failure that settled before the answer was known still rejects the call, even when a later item gives the answer; results and failures that settle after the answer are ignored.
 * @example
 * await someAsync({ array: [1, 2, 3], predicate: async (item) => item > 2 }) // true
 * await someAsync({ array: [], predicate: async () => true }) // false
 * @see {@link everyAsync} Requires every item to match.
 * @see {@link findAsync} Returns the first matching item.
 */
export async function someAsync<Item>({
    array,
    predicate,
    concurrency,
    signal,
    stopOnError = true,
}: SomeAsyncArgumentsType<Item>): Promise<boolean> {
    let matched = false;
    const outcomes = await runPool({
        functionName: "someAsync",
        array,
        worker: async (item: Item, index: number, source: readonly Item[]) => {
            if (await predicate(item, index, source)) matched = true;
        },
        concurrency,
        signal,
        stopOnError,
        isAnswerKnown: () => matched,
    });
    valuesOf({ functionName: "someAsync", outcomes });

    return matched;
}
