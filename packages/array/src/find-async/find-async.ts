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
    let foundIndex = -1;
    let found: Item | undefined;
    const inFlight = new Set<number>();
    const outcomes: PromiseSettledResult<void>[] = [];
    await runPool({
        functionName: "findAsync",
        array,
        worker: async (item: Item, index: number, source: readonly Item[]) => {
            if (foundIndex !== -1 && index > foundIndex) return;
            inFlight.add(index);
            try {
                if (await predicate(item, index, source)) {
                    if (foundIndex === -1 || index < foundIndex) {
                        foundIndex = index;
                        found = item;
                    }
                }
                outcomes[index] = { status: "fulfilled", value: undefined };
            } catch (reason) {
                if (foundIndex !== -1 && index > foundIndex) return;
                outcomes[index] = { status: "rejected", reason };
                if (stopOnError) throw reason;
            } finally {
                inFlight.delete(index);
            }
        },
        concurrency,
        signal,
        stopOnError,
        isAnswerKnown: () =>
            foundIndex !== -1 &&
            ![...inFlight].some((index) => index < foundIndex),
        resolveWhenAnswerKnown: true,
    });
    valuesOf({
        functionName: "findAsync",
        outcomes: foundIndex === -1 ? outcomes : outcomes.slice(0, foundIndex),
    });

    return found;
}
