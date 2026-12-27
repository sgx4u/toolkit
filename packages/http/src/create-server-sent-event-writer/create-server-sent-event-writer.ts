import { formatServerSentEvent } from "../format-server-sent-event/format-server-sent-event.js";
import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";

/**
 * Makes a `TransformStream` that turns events into the bytes of an event
 * stream.
 *
 * Use it on a server that has no web `Response`, with
 * {@link SERVER_SENT_EVENT_HEADERS}. It sends no keep-alive comments. An event
 * that cannot be written fails the stream.
 *
 * @throws {RangeError} As an error of the stream, for an event that {@link formatServerSentEvent} refuses.
 * @example
 * const events = new ReadableStream({
 *     start(controller) {
 *         controller.enqueue({ data: "hi" });
 *         controller.close();
 *     },
 * });
 * const bytes = events.pipeThrough(createServerSentEventWriter());
 * await new Response(bytes).text() // "data: hi\n\n"
 * @see {@link createServerSentEventResponse} Makes a whole web response.
 */
export function createServerSentEventWriter(): TransformStream<
    ServerSentEventInputType,
    Uint8Array
> {
    const encoder = new TextEncoder();

    return new TransformStream<ServerSentEventInputType, Uint8Array>({
        transform(event, controller) {
            controller.enqueue(encoder.encode(formatServerSentEvent(event)));
        },
    });
}
