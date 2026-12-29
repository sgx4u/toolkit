import { onAbort, toAsyncIterable } from "@sgx4u/async";
import type { AsyncItemsType } from "@sgx4u/async";
import { SERVER_SENT_EVENT_HEADERS } from "../constants/server-sent-event-headers.constant.js";
import { formatServerSentEvent } from "../format-server-sent-event/format-server-sent-event.js";
import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";
import { assertPositive } from "../utils/assert-number.util.js";
import { destroySource } from "../utils/destroy-source.util.js";
import { toTimerDelay } from "../utils/timer-delay.util.js";
import type { CreateServerSentEventResponseArgumentsType } from "./create-server-sent-event-response.type.js";

/**
 * Makes a `Response` that streams events to the client.
 *
 * It sets {@link SERVER_SENT_EVENT_HEADERS}, writes each event as {@link
 * formatServerSentEvent} does, and takes the next one only when the client has
 * room for it. The body ends when `events` ends. When the client goes away,
 * which cancels the body, or when `signal` aborts, `events` is closed. A
 * stream, a Node stream too, and a channel subscription close at once; an async
 * generator that is waiting closes when its wait ends, so give your own waits
 * the same signal. An error of `events`, or an event that cannot be written,
 * fails the body, and the client sees a broken connection. `onError` is told
 * why, so that you can log it.
 *
 * @throws {RangeError} When `heartbeatInterval` is not above 0.
 * @example
 * const response = createServerSentEventResponse({
 *     events: [{ data: "1" }, { data: "2", id: "b" }],
 * });
 * await response.text() // "data: 1\n\nid: b\ndata: 2\n\n"
 * @see {@link createServerSentEventChannel} Sends one set of events to many clients.
 * @see {@link readServerSentEvents} Reads the response.
 */
export function createServerSentEventResponse({
    events,
    heartbeatInterval = 15_000,
    signal,
    headers,
    onError,
}: CreateServerSentEventResponseArgumentsType): Response {
    assertPositive({
        functionName: "createServerSentEventResponse",
        name: "heartbeatInterval",
        value: heartbeatInterval,
    });

    const responseHeaders = new Headers(SERVER_SENT_EVENT_HEADERS);
    new Headers(headers).forEach((value, name) => {
        if (name === "set-cookie") responseHeaders.append(name, value);
        else responseHeaders.set(name, value);
    });

    const body = createBody({ events, heartbeatInterval, signal, onError });

    return new Response(body, { headers: responseHeaders });
}

/** Makes the body stream that pulls events and sends the keep-alives. */
function createBody({
    events,
    heartbeatInterval,
    signal,
    onError,
}: {
    events: AsyncItemsType<ServerSentEventInputType>;
    heartbeatInterval: number;
    signal: AbortSignal | undefined;
    onError: ((error: unknown) => void) | undefined;
}): ReadableStream<Uint8Array> {
    const encoder = new TextEncoder();
    const source = toAsyncIterable(events)[Symbol.asyncIterator]();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopListening: (() => void) | undefined;
    let isDone = false;

    /** Stops the timer and the abort listener. */
    function finish(): void {
        isDone = true;
        clearTimeout(timer);
        stopListening?.();
    }

    /** Tells the source that no more events are wanted, without waiting. */
    function closeSource(): void {
        destroySource(events);
        void source.return?.().catch(() => undefined);
    }

    /** Sends a comment after each interval in which nothing was sent. */
    function scheduleHeartbeat(
        controller: ReadableStreamDefaultController<Uint8Array>,
    ): void {
        clearTimeout(timer);
        if (heartbeatInterval === Number.POSITIVE_INFINITY) return;
        timer = setTimeout(() => {
            // A client that is not reading gets no pile of comments.
            if ((controller.desiredSize ?? 0) > 0) {
                controller.enqueue(encoder.encode(": keep-alive\n\n"));
            }

            scheduleHeartbeat(controller);
        }, toTimerDelay(heartbeatInterval));
    }

    return new ReadableStream<Uint8Array>({
        start(controller) {
            scheduleHeartbeat(controller);
            stopListening = onAbort({
                signal,
                listener: () => {
                    finish();
                    closeSource();
                    controller.close();
                },
            });
        },
        async pull(controller) {
            try {
                const step = await source.next();
                if (isDone) return;
                if (step.done === true) {
                    finish();
                    controller.close();
                    return;
                }

                controller.enqueue(
                    encoder.encode(formatServerSentEvent(step.value)),
                );
                scheduleHeartbeat(controller);
            } catch (error) {
                if (isDone) return;
                finish();
                closeSource();
                controller.error(error);
                onError?.(error);
            }
        },
        cancel() {
            finish();
            closeSource();
        },
    });
}
