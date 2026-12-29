import { onAbort, timeoutAsyncIterable } from "@sgx4u/async";
import type { AsyncItemsType } from "@sgx4u/async";
import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { destroySource } from "./destroy-source.util.js";
import type { EventReaderType } from "./event-reader.util.js";

/** Arguments for {@link readEvents}. */
type ReadEventsArgumentsType = {
    /** The pieces of the stream. */
    source: AsyncItemsType<string | Uint8Array>;
    /** The parser that reads them. */
    reader: EventReaderType;
    /** The most milliseconds to wait for the next piece. */
    idleTimeout?: number;
    /** Stops the read with its reason. */
    signal?: AbortSignal | undefined;
};

/**
 * Yields the events of a stream of pieces. The source is cancelled when the
 * consumer stops early, on an abort, on a timeout and on an error, and on an
 * abort a source with `destroy` is destroyed at once. No event is given after
 * `signal` aborts.
 */
export async function* readEvents({
    source,
    reader,
    idleTimeout = Number.POSITIVE_INFINITY,
    signal,
}: ReadEventsArgumentsType): AsyncGenerator<
    ServerSentEventType,
    void,
    undefined
> {
    const chunks = timeoutAsyncIterable({ source, idleTimeout, signal });
    const stopListening = onAbort({
        signal,
        listener: () => destroySource(source),
    });
    try {
        for await (const chunk of chunks) {
            const events: ServerSentEventType[] = [];
            try {
                reader.read(chunk, (event) => events.push(event));
            } catch (error) {
                // The events before the one that is too long are still given, so
                // the result does not depend on where the pieces were cut.
                yield* untilAborted({ events, signal });
                throw error;
            }

            yield* untilAborted({ events, signal });
        }
    } finally {
        stopListening();
    }
}

/** Yields the events of one piece, and throws when `signal` aborts between them. */
function* untilAborted({
    events,
    signal,
}: {
    events: ServerSentEventType[];
    signal: AbortSignal | undefined;
}): Generator<ServerSentEventType, void, undefined> {
    for (const event of events) {
        signal?.throwIfAborted();
        yield event;
    }
}
