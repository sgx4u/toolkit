import type { EventEmitterType } from "@sgx4u/state";

/** What a socket can send. */
export type WebSocketDataType =
    string | ArrayBuffer | ArrayBufferView<ArrayBuffer> | Blob;

/** The address of one connection, with its own protocols when it has any. */
export type WebSocketAddressType = {
    /** A `ws:` or `wss:` address. */
    url: string | URL;
    /**
     * Subprotocols to ask for, which replace the `protocols` of the client for
     * this connection.
     *
     * @defaultValue the `protocols` of the client
     */
    protocols?: string | string[];
};

/** What a `url` function is told about the connection it gives an address for. */
export type WebSocketUrlContextType = {
    /**
     * 0 for the first connection and for one that `reconnect` starts, and
     * otherwise the number of the reconnect, counted in a row.
     */
    attempt: number;
    /**
     * Aborts when the connection is given up while it is still being made:
     * after `connectTimeout`, on `reconnect` and on `close`.
     */
    signal: AbortSignal;
};

/** Why a connection ended. */
export type WebSocketEndType = {
    /**
     * The close code: the one of the socket, 1006 for a connection that timed
     * out or gave no address, and the one you gave to `close`.
     */
    code: number;
    /** The close reason, which is often empty. */
    reason: string;
    /**
     * What went wrong, when it is known: a `TimeoutError` `DOMException`, what
     * a `url` function, the socket constructor or `shouldReconnect` threw, or
     * the error of a socket that reports one. Browsers report none.
     */
    error: unknown;
};

/** Where a client stands. */
export type WebSocketClientStateType =
    "connecting" | "open" | "waiting" | "closed";

/**
 * The part of a socket the client uses. The `WebSocket` of browsers and of
 * Node, and the one of the `ws` package, all fit.
 */
export type WebSocketLikeType = {
    /** 1 while the socket is open. */
    readonly readyState: number;
    /** The subprotocol the server chose, or `""`. */
    readonly protocol: string;
    /** The client sets it to `"arraybuffer"`. */
    binaryType: string;
    /** Sends one message. */
    send(data: WebSocketDataType): void;
    /** Closes the connection. */
    close(code?: number, reason?: string): void;
    /**
     * Listens to `open`, `message`, `error` and `close`. A `message` event has
     * `data`, a `close` event has `code` and `reason`, and an `error` event may
     * have `error`.
     */
    addEventListener(
        type: "open" | "message" | "error" | "close",
        listener: (event: unknown) => void,
    ): void;
};

/** Arguments for {@link createWebSocketClient}. */
export type CreateWebSocketClientArgumentsType<Incoming, Outgoing> = {
    /**
     * The address, or a function that gives one for each connection, for
     * example with a fresh token. A function that throws or rejects counts as
     * a failed attempt and is tried again.
     */
    url:
        | string
        | URL
        | ((
              context: WebSocketUrlContextType,
          ) =>
              | string
              | URL
              | WebSocketAddressType
              | Promise<string | URL | WebSocketAddressType>);
    /**
     * Subprotocols to ask the server for.
     *
     * @defaultValue none
     */
    protocols?: string | string[];
    /**
     * Turns a received text or `ArrayBuffer` into your message. `undefined`
     * skips it, such as the answer to a heartbeat. What it throws is emitted
     * as `invalidMessage`. Give it whenever your messages are not the text or
     * the `ArrayBuffer` as it arrives.
     *
     * @defaultValue the data as it arrived
     */
    parse?: (data: string | ArrayBuffer) => Incoming | undefined;
    /**
     * Turns a message into what is sent. It runs inside `send`, so what it
     * throws reaches the caller. It is required when your messages are not
     * text or bytes.
     *
     * @defaultValue the message as it is
     */
    serialize?: (message: Outgoing) => WebSocketDataType;
    /**
     * The most messages kept while the socket is not open. A whole number of 0
     * or more, where 0 keeps none, or `Infinity`.
     *
     * @defaultValue 1000
     */
    maximumQueueSize?: number;
    /**
     * Returns the message that asks a silent server for a sign of life. The
     * server must answer it with any message.
     *
     * @defaultValue no heartbeat
     */
    getHeartbeat?: () => NoInfer<Outgoing>;
    /**
     * Milliseconds without a received message before the heartbeat is sent. A
     * number above 0.
     *
     * @defaultValue 25000
     */
    heartbeatInterval?: number;
    /**
     * Milliseconds after a heartbeat within which a message must arrive, or the
     * connection is replaced. A number above 0.
     *
     * @defaultValue 10000
     */
    heartbeatTimeout?: number;
    /**
     * Milliseconds for one connection to open, the `url` function included. A
     * number above 0.
     *
     * @defaultValue 10000
     */
    connectTimeout?: number;
    /**
     * Milliseconds the wait before the first reconnect is at most. Each wait is
     * between half and all of a length that doubles with every failure. A
     * number above 0.
     *
     * @defaultValue 1000
     */
    baseDelay?: number;
    /**
     * The longest wait in milliseconds. A number above 0.
     *
     * @defaultValue 30000
     */
    maximumDelay?: number;
    /**
     * The most reconnects in a row before the client closes. A connection that
     * stayed open for 5 seconds starts the count again. A whole number of 1 or
     * more, or `Infinity`.
     *
     * @defaultValue Infinity
     */
    maximumAttempts?: number;
    /**
     * Decides whether to reconnect after a connection ended. `undefined` keeps
     * the default, which is to reconnect unless the code is 1002, 1003, 1007,
     * 1008, 1010 or 3003. `true` does not go past `maximumAttempts`. What it
     * throws closes the client.
     *
     * @defaultValue the default for every end
     */
    shouldReconnect?: (end: WebSocketEndType) => boolean | undefined;
    /**
     * Makes the socket of one connection, for example one of the `ws` package
     * with headers. It gets the protocols as a list, which may be empty.
     *
     * @defaultValue `new WebSocket(url, protocols)`
     */
    createSocket?: (address: {
        url: string;
        protocols: string[];
    }) => WebSocketLikeType;
} & RequiredSerializeType<Outgoing>;

/** Makes `serialize` required for messages that a socket cannot send as they are. */
type RequiredSerializeType<Outgoing> = [Outgoing] extends [WebSocketDataType]
    ? unknown
    : { serialize: (message: Outgoing) => WebSocketDataType };

/** The events of a client, with their payloads. */
export type WebSocketClientEventsType<Incoming> = {
    /** A connection opened. */
    open: { protocol: string };
    /** A message arrived and `parse` gave a value for it. */
    message: Incoming;
    /** `parse` threw. The connection stays. */
    invalidMessage: { data: string | ArrayBuffer; error: unknown };
    /**
     * A connection ended, or an attempt to make one failed. `reconnect` is
     * `undefined` when the client is closed for good. After `reconnect()`
     * drops an open connection, its `attempt` and `delay` are 0. A
     * `reconnect()` that `shouldReconnect` calls reports the end it was asked
     * about, also with 0 and 0.
     */
    disconnect: WebSocketEndType & {
        reconnect: { attempt: number; delay: number } | undefined;
    };
    /** The state changed. */
    state: WebSocketClientStateType;
};

/** A connection that is kept open. No method needs a `this`. */
export type WebSocketClientType<Incoming, Outgoing> = {
    /**
     * Sends a message, or keeps it until the socket is open. `false` means it
     * was not taken: the queue is full or the client is closed.
     */
    send: (message: Outgoing) => boolean;
    /** Adds a listener and returns a function that removes it. */
    on: EventEmitterType<WebSocketClientEventsType<Incoming>>["on"];
    /** Returns where the client stands. */
    getState: () => WebSocketClientStateType;
    /**
     * Drops the current connection or wait and connects at once, with the count
     * of attempts back at 0. It does nothing after the client is closed.
     */
    reconnect: () => void;
    /**
     * Closes the connection for good: the queue is dropped, one last
     * `disconnect` is emitted and every listener is removed. The code, 1000
     * when left out, is 1000 or from 3000 to 4999, and the reason at most 123
     * bytes of UTF-8. Both go to the socket first: what it throws reaches the
     * caller and nothing changes. With no socket, as while waiting, they are
     * not checked.
     */
    close: (options?: { code?: number; reason?: string }) => void;
};
