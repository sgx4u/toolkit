import type { FindAsyncArgumentsType } from "./find-async.type.js";
import { runPool, valuesOf } from "../utils/async-pool.util.js";

/**
 * Returns the first item, in input order, whose predicate returns a truthy
 * value.
 *
 * An empty array, or no match, resolves to `undefined`. The earliest match in
 * input order wins, even when a later predicate call finishes first. Items
 * start in input order, and once an item matches no queued item starts. Calls
 * at higher indexes are not cancelled. With the default `concurrency` every
 * item starts at once, so nothing is saved.
 *
 * A failure at an index below the lowest known match, or with no match known,
 * follows `stopOnError`: when true, the first such failure rejects with that
 * failure. With `stopOnError` false and no match, the call waits for every item
 * first. An abort after the call has resolved has no effect. The input is not
 * mutated.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws {AggregateError} When `stopOnError` is false and a predicate call below the match fails before the call resolves; its `errors` are those failures in input order.
 * @throws The value of `signal.reason`, when `signal` is already aborted or aborts before the call resolves. No queued item starts after the abort, and a call already started runs to its end with its result dropped.
 * @decision The call resolves once every item before the lowest match has settled, and the results and failures of later items still running are ignored.
 * @example
 * await findAsync({ array: [1, 2, 3], predicate: async (item) => item > 1 }) // 2
 * @see {@link filterAsync} Returns every match.
 * @see {@link someAsync} Reports only whether one exists.
 */
export async function findAsync<Item>({
    array,
    predicate,
    concurrency,
    signal,
    stopOnError = true,
}: FindAsyncArgumentsType<Item>): Promise<Item | undefined> {
    let foundIndex = Number.POSITIVE_INFINITY;
    let found: Item | undefined;
    /** The first item that has not settled. */
    let pendingIndex = 0;
    const outcomes: PromiseSettledResult<void>[] = [];
    await runPool({
        functionName: "findAsync",
        array,
        worker: async (item: Item, index: number, source: readonly Item[]) => {
            if (index > foundIndex) return;

            try {
                const isMatch = await predicate(item, index, source);
                if (isMatch && index < foundIndex) {
                    foundIndex = index;
                    found = item;
                }

                outcomes[index] = { status: "fulfilled", value: undefined };
            } catch (reason) {
                if (index > foundIndex) return;

                outcomes[index] = { status: "rejected", reason };
                if (stopOnError) throw reason;
            }
        },
        concurrency,
        signal,
        stopOnError,
        isAnswerKnown: () => {
            while (outcomes[pendingIndex] !== undefined) pendingIndex += 1;

            return pendingIndex > foundIndex;
        },
    });
    valuesOf({
        functionName: "findAsync",
        outcomes: outcomes.slice(0, foundIndex),
    });

    return found;
}
