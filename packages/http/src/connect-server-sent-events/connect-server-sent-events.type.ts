/** What `onReconnect` is told before the client waits and connects again. */
export type ServerSentEventReconnectType = {
    /** The reconnects in a row without an open stream, counted from 1. */
    attempt: number;
    /** Milliseconds the client waits before it connects. */
    delay: number;
    /**
     * Why the last connection ended, or `undefined` when the server closed it.
     * For a status that is tried again it is a
     * `ServerSentEventResponseErrorType` whose response body is consumed.
     */
    error: unknown;
};

/** Arguments for {@link connectServerSentEvents}. */
export type ConnectServerSentEventsArgumentsType = {
    /** The address of the stream. */
    url: string | URL;
    /**
     * The HTTP method.
     *
     * @defaultValue "GET"
     */
    method?: string;
    /**
     * Request headers. `accept` is set to `text/event-stream` when you set
     * none, and `last-event-id` once there is a last id.
     */
    headers?: RequestInit["headers"];
    /**
     * The request body. With reconnects on it must not be a stream
     * or an async iterable.
     */
    body?: RequestInit["body"];
    /** Whether cookies are sent, as for `fetch`. */
    credentials?: RequestInit["credentials"];
    /** Stops the client: the loop rejects with the abort reason. */
    signal?: AbortSignal;
    /**
     * The function that makes each request.
     *
     * @defaultValue the global `fetch`
     */
    fetch?: (url: string | URL, init: RequestInit) => Promise<Response>;
    /**
     * Whether to connect again after the stream ends or breaks. A request that
     * is not a `GET` may do its work again on each connection, such as a paid
     * model call, so turn it on for one only when that is safe.
     *
     * @defaultValue true for `GET`, false for every other method
     */
    isReconnectEnabled?: boolean;
    /** The id to resume from, sent as `Last-Event-ID` on the first request. */
    lastEventId?: string;
    /**
     * Milliseconds to wait before a reconnect while the server has sent no
     * `retry:`. The wait is a random time from half of it to all of it, and
     * doubles while the reconnects keep failing. A number above 0. After a
     * connection that opened and gave no event the wait is at least 100.
     *
     * @defaultValue 1000
     */
    baseDelay?: number;
    /**
     * The longest wait in milliseconds, also when `baseDelay` is more. No wait
     * is shorter than a `retry:` time of the server, even a longer one. A
     * number above 0.
     *
     * @defaultValue 30000
     */
    maximumDelay?: number;
    /**
     * The most reconnects in a row that fail to open a stream, a whole number
     * of 1 or more, or `Infinity`.
     *
     * @defaultValue Infinity
     */
    maximumAttempts?: number;
    /**
     * Milliseconds without any byte, keep-alive comments included, after which
     * the connection counts as dead. It also limits the wait for the response.
     * Set it above the server's keep-alive interval. A number above 0.
     *
     * @defaultValue Infinity
     */
    idleTimeout?: number;
    /**
     * Statuses that end the client with an error, among 408, 425, 429, 500,
     * 502, 503, 504 and 529, which it otherwise tries again. Every other status that is
     * not 2xx always ends it.
     */
    finalStatuses?: number[];
    /**
     * The most characters one event may hold: its data and the line being
     * read. A number above 0, or `Infinity` for no limit.
     *
     * @defaultValue 10000000
     */
    maximumEventSize?: number;
    /** Called before each reconnect. */
    onReconnect?: (reconnect: ServerSentEventReconnectType) => void;
};
