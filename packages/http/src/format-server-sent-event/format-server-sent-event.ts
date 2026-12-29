import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";

/**
 * Writes one event as `text/event-stream` text, with the blank line that ends
 * it.
 *
 * `data` of several lines becomes several `data` lines, and a reader joins
 * them with `\n`, so a CR LF or a CR in it comes back as `\n`. Everything else
 * is read back as given. The event name `"message"` is the default and is not
 * written.
 *
 * @throws {RangeError} When `event` or `id` has a line break, `id` has a NUL character, or `retry` is not a whole number of 0 or more.
 * @example
 * formatServerSentEvent({ data: "a\nb", event: "add", id: "7" })
 * // "event: add\nid: 7\ndata: a\ndata: b\n\n"
 * formatServerSentEvent({ retry: 5000 }) // "retry: 5000\n\n"
 * @see {@link createServerSentEventResponse} Streams events as a response.
 * @see {@link parseServerSentEvents} Reads them back.
 */
export function formatServerSentEvent({
    data,
    event,
    id,
    retry,
}: ServerSentEventInputType): string {
    let text = "";
    if (event !== undefined && event !== "" && event !== "message") {
        assertFieldValue({ field: "event", value: event });
        text += `event: ${event}\n`;
    }
    if (id !== undefined) {
        assertFieldValue({ field: "id", value: id });
        text += `id: ${id}\n`;
    }
    if (retry !== undefined) {
        if (!Number.isSafeInteger(retry) || retry < 0) {
            throw new RangeError(
                `formatServerSentEvent: retry must be a whole number of 0 or more, received ${retry}`,
            );
        }

        text += `retry: ${retry}\n`;
    }
    if (data !== undefined) {
        for (const line of data.split(/\r\n|\r|\n/)) {
            text += `data: ${line}\n`;
        }
    }

    return `${text}\n`;
}

/** Fails for a value that a reader would cut or ignore. */
function assertFieldValue({
    field,
    value,
}: {
    field: "event" | "id";
    value: string;
}): void {
    const isValid =
        !value.includes("\n") &&
        !value.includes("\r") &&
        (field === "event" || !value.includes("\u0000"));
    if (!isValid) {
        const rule =
            field === "id" ? "no line break and no NUL" : "no line break";
        throw new RangeError(
            `formatServerSentEvent: ${field} must be a text with ${rule}, received ${JSON.stringify(value)}`,
        );
    }
}
