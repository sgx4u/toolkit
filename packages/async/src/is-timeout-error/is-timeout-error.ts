import { hasErrorName } from "../utils/error.util.js";

/**
 * Reports whether an error means that work took too long.
 *
 * It reads the `name`, so it knows the error of `withTimeout`, of
 * `AbortSignal.timeout` and of another realm or library. An abort by a user is
 * an abort error, not a timeout.
 *
 * @example
 * isTimeoutError(new DOMException("Too slow", "TimeoutError")) // true
 * isTimeoutError(new Error("Failed")) // false
 * @see {@link isAbortError} Reports whether work was called off.
 */
export function isTimeoutError(error: unknown): boolean {
    return hasErrorName(error, "TimeoutError");
}
