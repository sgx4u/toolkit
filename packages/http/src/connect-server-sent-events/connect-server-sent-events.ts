import { getBackoffDelay, sleep, withTimeout } from "@sgx4u/async";
import { isRetryableStatus } from "../is-retryable-status/is-retryable-status.js";
import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { assertCount, assertPositive } from "../utils/assert-number.util.js";
import { createEventReader } from "../utils/event-reader.util.js";
import type { EventReaderType } from "../utils/event-reader.util.js";
import { hasControlCharacter } from "../utils/header-text.util.js";
import { toHeaderValue } from "../utils/header-value.util.js";
import { readEvents } from "../utils/read-events.util.js";
import { redactError, redactUrlError } from "../utils/redact.util.js";
import { createResponseError, isEventStream } from "../utils/response.util.js";
import { isStreamBody } from "../utils/stream-body.util.js";
import type { ConnectServerSentEventsArgumentsType } from "./connect-server-sent-events.type.js";

const functionName = "connectServerSentEvents";

/** The kinds of address the global `fetch` can open. */
const fetchedProtocols = new Set(["http:", "https:", "data:", "blob:"]);

/** The shortest wait after a connection that opened and gave no event. */
const emptyConnectionDelay = 100;

/**
 * Opens an event stream with `fetch`, yields its events, and reconnects when
 * the connection ends.
 *
 * Unlike the browser's `EventSource` it can send headers, a body and any
 * method. With reconnects on, which is the default for `GET`, it connects
 * again after any error of `fetch`, such as a network error, a silent
 * connection, a status of 408, 425, 429, 500, 502, 503, 504 or 529, and also
 * after the server closes the stream. It sends the last id as `Last-Event-ID`,
 * waits the server's `retry:` time, or about `baseDelay` when it sent none, and
 * waits longer while it keeps failing.
 * It never waits less than a `retry:` time the server has sent, or less than
 * 100 milliseconds after a connection that opened and gave no event.
 * With reconnects off the loop ends when the stream ends and rejects when it
 * breaks.
 *
 * The loop ends when the server answers 204. To stop it yourself, leave the
 * loop when you get your last event, or abort `signal`.
 *
 * @throws {RangeError} As a rejection of the loop, when an argument is out of range or one event is longer than `maximumEventSize`.
 * @throws {TypeError} As a rejection of the loop, for a header that is not valid, for a last event id with a control character other than tab, and with the global `fetch` for a method that is not valid or an address that is not an `http:`, `https:`, `data:` or `blob:` one.
 * @throws As a rejection of the loop, a {@link ServerSentEventResponseErrorType} for a status that is not retried or a response that is not an event stream, the reason of `signal`, or the last error when no reconnect is left.
 * @example
 * const events = connectServerSentEvents({
 *     url: "https://api.example.com/events",
 *     fetch: async () =>
 *         new Response("data: done\n\n", {
 *             headers: { "content-type": "text/event-stream" },
 *         }),
 * });
 * for await (const event of events) {
 *     event.data // "done"
 *     break;
 * }
 * @see {@link readServerSentEvents} Reads a response you fetched yourself.
 * @see {@link createServerSentEventChannel} Answers `Last-Event-ID` on the server.
 */
export async function* connectServerSentEvents(
    connectArguments: ConnectServerSentEventsArgumentsType,
): AsyncGenerator<ServerSentEventType, void, undefined> {
    const {
        method = "GET",
        body,
        signal,
        isReconnectEnabled = method.toUpperCase() === "GET",
        baseDelay = 1000,
        maximumDelay = 30_000,
        maximumAttempts = Number.POSITIVE_INFINITY,
        idleTimeout = Number.POSITIVE_INFINITY,
        finalStatuses = [],
        maximumEventSize,
        onReconnect,
    } = connectArguments;
    let { lastEventId = "" } = connectArguments;
    assertArguments({
        method,
        body,
        isReconnectEnabled,
        baseDelay,
        maximumDelay,
        maximumAttempts,
        idleTimeout,
        lastEventId,
    });
    assertRequest(connectArguments);
    let retry: number | undefined;
    let attempt = 0;

    while (true) {
        signal?.throwIfAborted();
        assertSendableId(lastEventId);
        let isEmptyConnection = false;
        const reader = createEventReader({
            functionName,
            maximumEventSize,
            lastEventId,
        });
        let failure: { error: unknown } | undefined;
        let response: Response | undefined;
        try {
            response = await withTimeout({
                run: (requestSignal) =>
                    request({
                        connectArguments,
                        lastEventId,
                        signal: requestSignal,
                    }),
                timeout: idleTimeout,
                signal,
            });
        } catch (error) {
            failure = { error };
        }

        if (response?.status === 204) return;
        if (response !== undefined && !response.ok) {
            const error = createResponseError({ functionName, response });
            const isRetried =
                isReconnectEnabled &&
                isRetryableStatus(response.status) &&
                !finalStatuses.includes(response.status);
            if (!isRetried) throw error;
            failure = { error };
        } else if (response !== undefined) {
            if (!isEventStream(response)) {
                throw createResponseError({ functionName, response });
            }

            attempt = 0;
            isEmptyConnection = true;
            try {
                failure = yield* readConnection({
                    response,
                    reader,
                    idleTimeout,
                    signal,
                    onEvent: () => {
                        isEmptyConnection = false;
                    },
                });
            } finally {
                lastEventId = reader.lastEventId;
                retry = reader.retry ?? retry;
            }
        }

        signal?.throwIfAborted();
        if (!isReconnectEnabled) {
            if (failure !== undefined) throw failure.error;
            return;
        }

        attempt += 1;
        // Only a failure can get here: an open stream set the count back to 0.
        if (attempt > maximumAttempts) throw failure?.error;
        // Only now is another request certain: the body of an error that is
        // thrown stays unread, and this one is let go.
        if (response !== undefined && !response.ok) {
            await response.body?.cancel().catch(() => undefined);
        }

        const delay = getDelay({
            attempt,
            retry,
            baseDelay,
            maximumDelay,
            isEmptyConnection,
        });
        onReconnect?.({ attempt, delay, error: failure?.error });
        await sleep({ duration: delay, signal });
    }
}

/** Fails for an argument that would loop without a pause or never connect. */
function assertArguments({
    method,
    body,
    isReconnectEnabled,
    baseDelay,
    maximumDelay,
    maximumAttempts,
    idleTimeout,
    lastEventId,
}: {
    method: string;
    body: ConnectServerSentEventsArgumentsType["body"];
    isReconnectEnabled: boolean;
    baseDelay: number;
    maximumDelay: number;
    maximumAttempts: number;
    idleTimeout: number;
    lastEventId: string;
}): void {
    const durations = { baseDelay, maximumDelay, idleTimeout };
    for (const [name, value] of Object.entries(durations)) {
        assertPositive({ functionName, name, value });
    }

    assertCount({
        functionName,
        name: "maximumAttempts",
        value: maximumAttempts,
        minimum: 1,
    });
    if (["\0", "\r", "\n"].some((mark) => lastEventId.includes(mark))) {
        throw new RangeError(
            `${functionName}: lastEventId must be a text with no line break and no NUL, received ${JSON.stringify(lastEventId)}`,
        );
    }
    if (body != null && /^(get|head)$/i.test(method)) {
        throw new RangeError(
            `${functionName}: method must be one that takes a body, such as POST, received ${method}`,
        );
    }
    if (isReconnectEnabled && isStreamBody(body)) {
        throw new RangeError(
            `${functionName}: body must be a value that can be sent again, received a stream`,
        );
    }
}

/**
 * Throws for a request that can never be made, such as a bad header or
 * address. It would otherwise be tried again like a lost network, for ever.
 */
function assertRequest({
    url,
    method = "GET",
    headers,
    fetch: fetchResponse,
}: ConnectServerSentEventsArgumentsType): void {
    const requestHeaders = createHeaders(headers);
    requestHeaders.forEach((value, name) => {
        // The value may be a secret, so only the name is shown.
        if (hasControlCharacter(value)) {
            throw new TypeError(
                `${functionName}: headers must hold no control character other than tab, received one in ${name}`,
            );
        }
    });
    // Your own `fetch` may take an address that `Request` does not.
    if (fetchResponse === undefined) {
        const { protocol } = new URL(
            createRequest(url, { method, headers: requestHeaders }).url,
        );
        // `localhost:3000` without `http://` is an address of its own kind.
        if (!fetchedProtocols.has(protocol)) {
            throw new TypeError(
                `${functionName}: url must be an http, https, data or blob address, received the protocol ${protocol}`,
            );
        }
    }
}

/** Makes the headers, or throws an error that does not quote their values. */
function createHeaders(
    headers: ConnectServerSentEventsArgumentsType["headers"] = {},
): Headers {
    try {
        return new Headers(headers);
    } catch (error) {
        const pairs =
            Symbol.iterator in headers
                ? [...(headers as Iterable<readonly string[]>)]
                : Object.entries(headers);
        // The platform quotes a value without its outer whitespace.
        throw redactError(
            error,
            pairs.map(([, value]) => [String(value).trim(), "[hidden]"]),
        );
    }
}

/** Makes the request, or throws an error without the secrets of its address. */
function createRequest(url: string | URL, init: RequestInit): Request {
    try {
        return new Request(url, init);
    } catch (error) {
        throw redactUrlError(error, String(url));
    }
}

/**
 * Throws for a last event id that `fetch` refuses as a header, which would
 * otherwise fail every reconnect like a lost network.
 */
function assertSendableId(lastEventId: string): void {
    if (hasControlCharacter(lastEventId)) {
        throw new TypeError(
            `${functionName}: the last event id must hold no control character to be sent as a header, received ${JSON.stringify(lastEventId)}`,
        );
    }
}

/** Makes one request with the headers of an event stream. */
function request({
    connectArguments: {
        url,
        method = "GET",
        headers,
        body,
        credentials,
        fetch: fetchResponse,
    },
    lastEventId,
    signal,
}: {
    connectArguments: ConnectServerSentEventsArgumentsType;
    lastEventId: string;
    signal: AbortSignal;
}): Promise<Response> {
    const requestHeaders = new Headers(headers);
    if (!requestHeaders.has("accept")) {
        requestHeaders.set("accept", "text/event-stream");
    }
    if (lastEventId !== "") {
        requestHeaders.set("last-event-id", toHeaderValue(lastEventId));
    }

    const init: RequestInit = {
        method,
        headers: requestHeaders,
        signal,
        ...(body !== undefined && { body }),
        ...(credentials !== undefined && { credentials }),
        // Node needs this to send a body that is a stream.
        ...(isStreamBody(body) && { duplex: "half" }),
    };

    return fetchResponse === undefined
        ? fetch(url, init)
        : fetchResponse(url, init);
}

/**
 * Yields the events of one connection, and returns why it broke, or
 * `undefined` when the server closed it.
 *
 * An error of the caller's own loop, the abort and an event that is too long
 * are thrown, because another connection does not help with them.
 */
async function* readConnection({
    response,
    reader,
    idleTimeout,
    signal,
    onEvent,
}: {
    response: Response;
    reader: EventReaderType;
    idleTimeout: number;
    signal: AbortSignal | undefined;
    onEvent: () => void;
}): AsyncGenerator<
    ServerSentEventType,
    { error: unknown } | undefined,
    undefined
> {
    const events = readEvents({
        source: response.body ?? [],
        reader,
        idleTimeout,
        signal,
    });
    try {
        while (true) {
            let step: IteratorResult<ServerSentEventType, void>;
            try {
                step = await events.next();
            } catch (error) {
                signal?.throwIfAborted();
                if (error instanceof RangeError) throw error;
                return { error };
            }

            if (step.done === true) return undefined;
            onEvent();
            yield step.value;
        }
    } finally {
        await events.return();
    }
}

/**
 * The wait before a reconnect: the server's `retry` time at first, then
 * exponential backoff with half of it random, so that many clients of a server
 * that restarts do not all come back at once. It is never shorter than
 * `retry`, nor than a short pause after a connection that gave no event.
 */
function getDelay({
    attempt,
    retry,
    baseDelay,
    maximumDelay,
    isEmptyConnection,
}: {
    attempt: number;
    retry: number | undefined;
    baseDelay: number;
    maximumDelay: number;
    isEmptyConnection: boolean;
}): number {
    const delay =
        attempt === 1 && retry !== undefined
            ? retry
            : getBackoffDelay({
                  attempt,
                  baseDelay: Math.max(baseDelay, retry ?? 0),
                  maximumDelay,
                  jitter: "equal",
              });

    return Math.max(
        delay,
        retry ?? 0,
        isEmptyConnection ? emptyConnectionDelay : 0,
    );
}
