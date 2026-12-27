import { runUntilAbort } from "../utils/abort.util.js";
import { toDelay } from "../utils/delay.util.js";
import { timeoutError } from "../utils/error.util.js";
import type { WithTimeoutArgumentsType } from "./with-timeout.type.js";

/**
 * Runs `run` and rejects when it takes longer than `timeout` milliseconds.
 *
 * On a timeout the signal given to `run` aborts, and the call rejects with a
 * `DOMException` named `"TimeoutError"`. An abort of your `signal` aborts it
 * too and rejects with that reason. A negative or `NaN` `timeout` is `0`, and
 * one longer than a timer can wait is shortened to 2147483647. The timer is
 * cleared when the call settles.
 *
 * @returns A promise of the value `run` resolves to.
 * @throws As a rejection, a `TimeoutError` `DOMException`, the reason of `signal`, or the error of `run`.
 * @example
 * await withTimeout({ run: async () => "done", timeout: 1000 }) // "done"
 * await withTimeout({ run: () => new Promise(() => {}), timeout: 10 })
 * // rejects with a "TimeoutError" DOMException
 * @see {@link isTimeoutError} Reports whether an error is a timeout.
 * @see {@link timeoutAsyncIterable} Limits the wait for each item of a stream.
 * @see {@link retry} Tries again after a failure.
 */
export async function withTimeout<Value>({
    run,
    timeout,
    signal,
}: WithTimeoutArgumentsType<Value>): Promise<Value> {
    const controller = new AbortController();
    const combined =
        signal === undefined
            ? controller.signal
            : AbortSignal.any([signal, controller.signal]);
    const timer = setTimeout(() => {
        controller.abort(timeoutError("The operation timed out."));
    }, toDelay(timeout));
    try {
        return await runUntilAbort(() => run(combined), combined);
    } finally {
        clearTimeout(timer);
    }
}
