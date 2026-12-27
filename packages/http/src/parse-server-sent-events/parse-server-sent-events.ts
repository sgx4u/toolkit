import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { createEventReader } from "../utils/event-reader.util.js";

/**
 * Parses a whole `text/event-stream` text into its events.
 *
 * It reads the text as the HTML standard does: lines may end in LF, CR LF or
 * CR, a leading byte order mark and comment lines are skipped, and several
 * `data` lines are joined with `\n`. An event ends at a blank line, so text
 * after the last blank line gives no event. A block without `data` gives none
 * either. Nothing throws.
 *
 * @example
 * parseServerSentEvents("event: add\ndata: 1\ndata: 2\n\n")
 * // [{ event: "add", data: "1\n2", id: "" }]
 * parseServerSentEvents("data: cut off") // []
 * @see {@link createServerSentEventParser} Parses a text that arrives in pieces.
 * @see {@link readServerSentEvents} Reads the events of a response.
 * @see {@link formatServerSentEvent} Writes one event.
 */
export function parseServerSentEvents(text: string): ServerSentEventType[] {
    const events: ServerSentEventType[] = [];
    createEventReader({
        functionName: "parseServerSentEvents",
        maximumEventSize: Number.POSITIVE_INFINITY,
    }).read(text, (event) => events.push(event));

    return events;
}
