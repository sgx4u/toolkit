import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { createEventReader } from "../utils/event-reader.util.js";
import { readEvents } from "../utils/read-events.util.js";
import { createResponseError, isEventStream } from "../utils/response.util.js";
import type { ReadServerSentEventsArgumentsType } from "./read-server-sent-events.type.js";

/**
 * Reads the events of a response or a stream, one at a time.
 *
 * It parses as {@link parseServerSentEvents} does, so an event that the stream
 * ends without closing is dropped. A `Response` must have a 2xx status and the
 * content type `text/event-stream`; a status of 204 gives no events. Leaving
 * the loop early cancels the stream, and so does an abort or an error. A Node
 * stream is destroyed. An async generator that is waiting closes when its wait
 * ends, so give your own waits the same signal. It does not reconnect. Use it
 * for the answer of a `POST`, such as a model's reply.
 *
 * @throws {RangeError} As a rejection of the loop, when `maximumEventSize` is not above 0 or one event is longer than it.
 * @throws As a rejection of the loop, a {@link ServerSentEventResponseErrorType} for a response that is not an event stream, the reason of `signal`, or the error of the source.
 * @example
 * const response = new Response("data: hi\n\n", {
 *     headers: { "content-type": "text/event-stream" },
 * });
 * for await (const event of readServerSentEvents({ source: response })) {
 *     event.data // "hi"
 * }
 * @see {@link connectServerSentEvents} Opens the stream itself and reconnects.
 */
export async function* readServerSentEvents({
    source,
    signal,
    maximumEventSize,
}: ReadServerSentEventsArgumentsType): AsyncGenerator<
    ServerSentEventType,
    void,
    undefined
> {
    const functionName = "readServerSentEvents";
    const reader = createEventReader({ functionName, maximumEventSize });

    let chunks = source;
    if (typeof source === "object" && "headers" in source && "ok" in source) {
        const response = source as Response;
        if (response.status === 204) return;
        if (!response.ok || !isEventStream(response)) {
            throw createResponseError({ functionName, response });
        }

        chunks = response.body ?? [];
    }

    yield* readEvents({
        source: chunks as Exclude<typeof chunks, Response>,
        reader,
        signal,
    });
}
