import type { EveryAsyncArgumentsType } from "./every-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Reports whether every item's predicate returns a truthy value.
 *
 * An empty array resolves to `true`. Once a predicate returns a falsy value, no
 * queued item starts and the call resolves to `false` at once. Calls already in
 * flight are not cancelled. With the default `concurrency` every item starts at
 * once, so nothing is saved.
 *
 * With `stopOnError` true, the first failure before the answer is known rejects
 * with that failure. With `stopOnError` false and no falsy result, the call
 * waits for every item first. The input is not mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and a predicate call fails before the answer is known; its `errors` are those failures in input order.
 * @throws The value of `signal.reason`, when `signal` is already aborted or aborts before every item settles. No queued item starts after the abort.
 * @decision With `stopOnError: false`, a failure that settled before the answer was known still rejects the call, even when a later item gives the answer; results and failures that settle after the answer are ignored.
 * @example
 * await everyAsync({ array: [1, 2, 3], predicate: async (item) => item > 0 }) // true
 * await everyAsync({ array: [1, 2, 3], predicate: async (item) => item > 1 }) // false
 * @see {@link someAsync} Needs only one match.
 * @see {@link filterAsync} Keeps the matching items.
 */
export async function everyAsync<Item>({
    array,
    predicate,
    concurrency,
    signal,
    stopOnError = true,
}: EveryAsyncArgumentsType<Item>): Promise<boolean> {
    let failedCheck = false;
    const outcomes = await runPool({
        functionName: "everyAsync",
        array,
        worker: async (item: Item, index: number, source: readonly Item[]) => {
            if (!(await predicate(item, index, source))) failedCheck = true;
        },
        concurrency,
        signal,
        stopOnError,
        isAnswerKnown: () => failedCheck,
        resolveWhenAnswerKnown: true,
    });
    valuesOf({ functionName: "everyAsync", outcomes });

    return !failedCheck;
}
