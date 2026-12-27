import { httpErrorKey } from "../constants/http-error.constant.js";
import { getStatusText } from "../get-status-text/get-status-text.js";
import { headersToObject } from "../headers-to-object/headers-to-object.js";
import type { HttpErrorArgumentsType } from "./http-error.type.js";

/**
 * An error for an HTTP answer, with its `status`, `statusText`, `headers` and
 * `details`.
 *
 * The headers are kept as a plain object with lowercase names, so the error
 * can be logged and passed to `getRateLimitReset`. An empty `statusText`, as
 * over HTTP/2, is replaced by the registered phrase. Its `name` is
 * `HttpError`. Creating one does not throw.
 *
 * @example
 * new HttpError({ status: 404 }).message // "404 Not Found"
 * new HttpError({ status: 429, headers: { "Retry-After": "2" } }).headers // { "retry-after": "2" }
 * @see {@link isHttpError} Tells whether a thrown value is one.
 * @see {@link toProblemDetails} Writes one as a response body.
 */
export class HttpError extends Error {
    /** The status code. */
    readonly status: number;
    /** The reason phrase. */
    readonly statusText: string;
    /** The headers, names lowercased. */
    readonly headers: Record<string, string | string[]>;
    /** More about the failure. */
    readonly details: unknown;

    /** Creates the error from the status and what else is known. */
    constructor({
        status,
        statusText: reason,
        message,
        headers = {},
        details,
        cause,
    }: HttpErrorArgumentsType) {
        // HTTP/2 sends no phrase, so `response.statusText` is `""` there.
        const statusText = reason || (getStatusText(status) ?? "");
        super(
            message ?? `${status} ${statusText}`.trim(),
            cause === undefined ? undefined : { cause },
        );
        this.name = "HttpError";
        // Not enumerable, so it stays out of logs and comparisons.
        Object.defineProperty(this, httpErrorKey, { value: true });
        this.status = status;
        this.statusText = statusText;
        this.headers = headersToObject(headers);
        this.details = details;
    }
}
