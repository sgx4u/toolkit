import { isErrorValue, readProperty } from "../utils/value.util.js";

/**
 * Tells whether a value is an error with a text or number `code`, such as
 * `ENOENT` from Node or `23505` from a database.
 *
 * A plain object with a `code` is not an error and gives `false`. A
 * `DOMException` has a number `code` of its own.
 *
 * @example
 * isErrorWithCode(Object.assign(new Error("No file"), { code: "ENOENT" }))
 * // true
 *
 * @example
 * isErrorWithCode({ code: "ENOENT" }) // false
 *
 * @see {@link findCause}
 */
export function isErrorWithCode(
    value: unknown,
): value is Error & { code: string | number } {
    if (!isErrorValue(value)) return false;
    const code = readProperty(value, "code");

    return typeof code === "string" || typeof code === "number";
}
