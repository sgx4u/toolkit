import { parseContentType } from "../parse-content-type/parse-content-type.js";
import type { ServerSentEventResponseErrorType } from "../types/response-error.type.js";

/** Reports whether a response declares an event stream. */
export function isEventStream(response: Response): boolean {
    const type = response.headers.get("content-type") ?? "";

    return parseContentType(type)?.mediaType === "text/event-stream";
}

/** Makes the error for a response that cannot be read as an event stream. */
export function createResponseError({
    functionName,
    response,
}: {
    functionName: string;
    response: Response;
}): ServerSentEventResponseErrorType {
    const message = response.ok
        ? `${functionName}: response must have content type text/event-stream, received ${response.headers.get("content-type") ?? "none"}`
        : `${functionName}: response must have a 2xx status, received ${response.status}`;

    return Object.assign(new Error(message), {
        name: "ServerSentEventResponseError" as const,
        status: response.status,
        response,
    });
}
