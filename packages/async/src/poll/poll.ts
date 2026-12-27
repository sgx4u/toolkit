import { runUntilAbort } from "../utils/abort.util.js";
import { assertCount } from "../utils/assert.util.js";
import { timeoutError } from "../utils/error.util.js";
import { wait } from "../utils/wait.util.js";
import { withTimeout } from "../with-timeout/with-timeout.js";
import type { PollArgumentsType } from "./poll.type.js";

/**
 * Calls `run` until its result is the one you wait for, and resolves with it.
 *
 * Without `shouldStop` it waits for a truthy result, so `poll({ run: isReady })`
 * waits until a condition is true. The first attempt starts at once. The call
 * has no end of its own: give it a `timeout`, `maximumAttempts` or a `signal`
 * when the result may never come. An error of `run` ends the polling; wrap the
 * work in {@link retry} when a failed attempt should not.
 *
 * @throws As a rejection, a `TimeoutError` `DOMException` when `timeout` or `maximumAttempts` runs out, the reason of `signal`, the error of `run`, or a `RangeError` when `maximumAttempts` is not a positive integer or `Infinity`.
 * @example
 * await poll({
 *     run: async () => ({ status: "done" }),
 *     shouldStop: (job) => job.status === "done",
 *     interval: 2000,
 *     timeout: 60_000,
 * }) // { status: "done" }
 * @see {@link retry} Tries again after a failure, with growing waits.
 */
export async function poll<Value>({
    run,
    shouldStop = Boolean,
    interval = 1000,
    timeout,
    maximumAttempts = Number.POSITIVE_INFINITY,
    signal,
}: PollArgumentsType<Value>): Promise<Value> {
    assertCount({
        functionName: "poll",
        name: "maximumAttempts",
        value: maximumAttempts,
    });

    /** Calls `run` until its result is the one to stop at. */
    const start = async (runSignal: AbortSignal): Promise<Value> => {
        for (let attempt = 1; ; attempt += 1) {
            const value = await run({ attempt, signal: runSignal });
            // The call may have rejected while `run` was working.
            runSignal.throwIfAborted();
            if (shouldStop(value)) return value;
            if (attempt >= maximumAttempts) {
                throw timeoutError(
                    `The result did not come within ${maximumAttempts} attempts.`,
                );
            }

            await wait(interval, runSignal);
        }
    };

    if (timeout === undefined) {
        const runSignal = signal ?? new AbortController().signal;
        return runUntilAbort(() => start(runSignal), runSignal);
    }

    return withTimeout({
        run: start,
        timeout,
        signal,
    });
}
