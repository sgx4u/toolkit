import { upstreamErrorKey } from "../constants/http-error.constant.js";
import { getStatusText } from "../get-status-text/get-status-text.js";
import type { HttpError } from "../http-error/http-error.js";
import { isHttpError } from "../is-http-error/is-http-error.js";
import type { ProblemDetailsType } from "./to-problem-details.type.js";

/**
 * Writes an error as an RFC 9457 problem details object.
 *
 * An `HttpError` below 500 gives its `status`, its phrase as `title`, and its
 * message as `detail` when it says more than the status. The own fields of an
 * object in `details`, a class instance too, are added, and may replace all but
 * `status`; other `details`, such as a list or a `Map`, go in `errors`. An
 * `HttpError` of 500 or more gives only `status` and `title`, and any other
 * value gives a plain 500, so that its message does not reach the client. Send
 * it with the content type `application/problem+json`. Nothing throws and
 * nothing is mutated.
 *
 * An `HttpError` that {@link createFetchClient} rejects with gives a plain 500
 * too, whatever its status. To pass a status on, catch the error where you make
 * the call and throw an `HttpError` of your own. A copy of the error, such as
 * one rebuilt from a message between workers, counts as your own.
 *
 * @decision An error of `createFetchClient` gives a plain 500, because it holds the address and the body of the other server, and its status answers your server's request, not your client's.
 *
 * @example
 * toProblemDetails(new HttpError({ status: 404, message: "No such user" }))
 * // { title: "Not Found", detail: "No such user", status: 404 }
 * toProblemDetails(new Error("password is wrong for db"))
 * // { title: "Internal Server Error", status: 500 }
 * @see {@link parseProblemDetails} Reads one.
 * @see {@link HttpError} The error to throw.
 */
export function toProblemDetails(error: unknown): ProblemDetailsType {
    if (!isHttpError(error) || upstreamErrorKey in error) {
        return { title: "Internal Server Error", status: 500 };
    }

    const title = error.statusText || getStatusText(error.status);
    const head = title === undefined ? {} : { title };
    if (error.status >= 500) return { ...head, status: error.status };

    const isDefault =
        error.message === `${error.status} ${error.statusText}`.trim();

    return {
        ...head,
        ...(isDefault || error.message === "" ? {} : { detail: error.message }),
        ...readExtensions(error),
        status: error.status,
    };
}

/** The members that the details of an error add. */
function readExtensions({ details }: HttpError): Record<string, unknown> {
    if (details === undefined || details === null) return {};

    return Object.prototype.toString.call(details) === "[object Object]"
        ? (details as Record<string, unknown>)
        : { errors: details };
}
