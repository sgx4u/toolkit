import type { ReduceAsyncArgumentsType } from "./reduce-async.type.js";

/**
 * Reduces the array from left to right, waiting for each step.
 *
 * Steps run one at a time, because each needs the accumulator the one before it
 * returned, so there is no `concurrency` option. An empty array resolves to
 * `initialValue` without calling the reducer. The first failing step rejects
 * the call with its error and no later step runs. A signal that is already
 * aborted rejects before any step; an abort during the run rejects at once,
 * even while a step is pending, and no further step starts. The input is not
 * mutated.
 *
 * @throws The error of the first failing step. The promise rejects with it.
 * @throws `signal.reason` When the signal aborts. The promise rejects with it.
 * @decision The array is read in place and never copied at the start, so a step sees the array as it is when that step starts.
 * @example
 * await reduceAsync({ array: [1, 2, 3], initialValue: 0, reducer: async (sum, item) => sum + item }) // 6
 * @see {@link mapAsync} Runs the calls in parallel and keeps one result per item.
 */
export async function reduceAsync<Item, Result>({
    array,
    reducer,
    initialValue,
    signal,
}: ReduceAsyncArgumentsType<Item, Result>): Promise<Result> {
    signal?.throwIfAborted();

    let rejectAborted!: (reason: unknown) => void;
    const aborted = new Promise<never>((_resolve, reject) => {
        rejectAborted = reject;
    });
    signal?.addEventListener("abort", onAbort, { once: true });

    /** Rejects the call with the abort reason. */
    function onAbort(): void {
        rejectAborted(signal?.reason);
    }

    /** Runs the steps in order until the array ends or the signal aborts. */
    async function runSteps(): Promise<Result> {
        let accumulator = initialValue;
        for (const [index, item] of array.entries()) {
            if (signal?.aborted) break;
            accumulator = await reducer(accumulator, item, index, array);
        }

        return accumulator;
    }

    try {
        return await Promise.race([runSteps(), aborted]);
    } finally {
        signal?.removeEventListener("abort", onAbort);
    }
}
