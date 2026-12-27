import { getErrorMessage } from "../get-error-message/get-error-message.js";
import { isErrorValue } from "../utils/value.util.js";

/**
 * Turns any thrown value into an `Error`.
 *
 * An error is returned as it is, the same object. Anything else gives a new
 * `Error` with the message `getErrorMessage` reads from it. An object is kept
 * as the `cause`, so nothing it holds is lost. Nothing throws.
 *
 * @example
 * toError("Disk full").message // "Disk full"
 *
 * @example
 * toError({ error: "Not found", status: 404 }).cause
 * // { error: "Not found", status: 404 }
 *
 * @see {@link getErrorMessage}
 * @see {@link attempt}
 */
export function toError(value: unknown): Error {
    if (isErrorValue(value)) return value;

    const message = getErrorMessage(value);

    return typeof value === "object" && value !== null
        ? new Error(message, { cause: value })
        : new Error(message);
}
