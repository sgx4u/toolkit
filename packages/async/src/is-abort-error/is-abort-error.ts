import { hasErrorName } from "../utils/error.util.js";

/**
 * Reports whether an error means that work was called off, not that it failed.
 *
 * Use it to stay quiet when a user cancels or a newer request replaces an
 * older one. It reads the `name`, so it also knows an error from another
 * realm or library, where `instanceof` fails. A signal aborted with a reason
 * of your own rejects with that reason, which is not an abort error, and one
 * from `AbortSignal.timeout` is a timeout error.
 *
 * @example
 * isAbortError(new DOMException("Stopped", "AbortError")) // true
 * isAbortError(new Error("Failed")) // false
 * @see {@link isTimeoutError} Reports whether work took too long.
 */
export function isAbortError(error: unknown): boolean {
    return hasErrorName(error, "AbortError");
}
