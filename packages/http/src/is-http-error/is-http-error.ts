import { httpErrorKey } from "../constants/http-error.constant.js";
import type { HttpError } from "../http-error/http-error.js";

/**
 * Tells whether a value is an `HttpError`, also one from another copy of the
 * package or another realm.
 *
 * It is `true` for an `HttpError` and for a subclass of it, also one with a
 * name of its own, and for a plain copy that has the name `HttpError`, such as
 * one rebuilt from a message between workers. Both need a number `status`, a
 * text `statusText` and an object `headers`. It does not rely on
 * `instanceof`. Nothing throws.
 *
 * @example
 * isHttpError(new HttpError({ status: 404 })) // true
 * isHttpError(new Error("404")) // false
 * @see {@link HttpError} The error it looks for.
 */
export function isHttpError(value: unknown): value is HttpError {
    if (typeof value !== "object" || value === null) return false;
    const error = value as Partial<HttpError> & { [httpErrorKey]?: unknown };

    return (
        (error[httpErrorKey] === true || error.name === "HttpError") &&
        typeof error.status === "number" &&
        typeof error.statusText === "string" &&
        typeof error.headers === "object"
    );
}
