import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { createEventReader } from "../utils/event-reader.util.js";
import type {
    CreateServerSentEventParserArgumentsType,
    ServerSentEventParserType,
} from "./create-server-sent-event-parser.type.js";

/**
 * Makes a parser for a `text/event-stream` that arrives in pieces.
 *
 * Feed it text or bytes as they come. The events are the same however the
 * stream is cut into pieces. It parses as {@link parseServerSentEvents} does.
 * Use one parser for one stream, and feed it either text or bytes.
 *
 * `maximumEventSize` guards the memory against a server that never ends an
 * event. When `feed` or `flush` throws for it, the events of that call are
 * lost, and the parser needs `reset` before it is used again.
 *
 * @throws {RangeError} When `maximumEventSize` is not above 0, and from `feed` and `flush` when one event is longer than it.
 * @example
 * const parser = createServerSentEventParser();
 * parser.feed("data: hel") // []
 * parser.feed("lo\n\n") // [{ event: "message", data: "hello", id: "" }]
 * parser.feed("data: bye") // []
 * parser.flush() // [{ event: "message", data: "bye", id: "" }]
 * @see {@link parseServerSentEvents} Parses a whole text.
 * @see {@link readServerSentEvents} Reads the events of a response.
 */
export function createServerSentEventParser({
    maximumEventSize,
}: CreateServerSentEventParserArgumentsType = {}): ServerSentEventParserType {
    const reader = createEventReader({
        functionName: "createServerSentEventParser",
        maximumEventSize,
    });

    /** Collects the events that one step of the parser finishes. */
    function collect(
        step: (push: (event: ServerSentEventType) => void) => void,
    ): ServerSentEventType[] {
        const events: ServerSentEventType[] = [];
        step((event) => events.push(event));

        return events;
    }

    return {
        feed: (chunk) => collect((push) => reader.read(chunk, push)),
        flush: () => collect((push) => reader.end(push)),
        reset: () => reader.reset(),
        get lastEventId() {
            return reader.lastEventId;
        },
        get retry() {
            return reader.retry;
        },
    };
}
