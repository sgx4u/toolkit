import { getBackoffDelay } from "@sgx4u/async";
import { createEventEmitter } from "@sgx4u/state";
import { assertCount, assertPositive } from "../utils/assert-number.util.js";
import { toTimerDelay } from "../utils/timer-delay.util.js";
import type {
    CreateWebSocketClientArgumentsType,
    WebSocketAddressType,
    WebSocketClientEventsType,
    WebSocketClientStateType,
    WebSocketClientType,
    WebSocketDataType,
    WebSocketEndType,
    WebSocketLikeType,
} from "./create-web-socket-client.type.js";

const functionName = "createWebSocketClient";

/** The close codes after which another connection would end the same way. */
const finalCodes = new Set([1002, 1003, 1007, 1008, 1010, 3003]);

/** The code of a connection that ended without a close frame. */
const abnormalCode = 1006;

/** How long a connection lasts before the count of attempts starts again. */
const stableDuration = 5000;

/** Where a browser says it is online again; Node has no such methods. */
const network = globalThis as {
    addEventListener?: (type: "online", listener: () => void) => void;
    removeEventListener?: (type: "online", listener: () => void) => void;
};

/** What a `message`, `close` or `error` event of a socket holds. */
type SocketEventType = {
    data: string | ArrayBuffer;
    code: number;
    reason: string;
    error?: unknown;
};

/**
 * Keeps a WebSocket connected: reconnects with backoff, queues messages while
 * offline, and replaces a silent connection after a heartbeat.
 *
 * It connects at once, and listeners added in the same tick miss nothing.
 * After a connection ends it waits and connects again, until `close`, a close
 * code of 1002, 1003, 1007, 1008, 1010 or 3003, or `maximumAttempts`. In a
 * browser an `online` event ends a wait early. A socket that cannot be made,
 * for example for a bad address from a `url` function, closes the client at
 * once.
 *
 * A message sent while the socket is not open is queued. The queue goes out in
 * order after the `open` listeners ran, so what a listener sends goes first,
 * unless it awaits something before it sends. A queued message that the
 * socket's `send` throws on is dropped and reported as an uncaught error.
 * Delivery is not promised: a message handed to a socket that then drops is
 * lost. Knowing that it arrived needs an answer from the server, which is part
 * of the caller's protocol.
 *
 * The state has already changed when an event is emitted. Events reach every
 * listener in the order they happened: those that a listener causes with
 * `close` or `reconnect` come after all listeners got the current one, so
 * until then `getState` is ahead of it. A listener that throws is reported as
 * an uncaught error and does not disturb the client. A client that closes, by
 * `close` or by itself, removes every listener after its last event.
 *
 * @throws {RangeError} When a duration or a count is out of range.
 * @throws What the socket constructor throws for a `url` that is not a function, such as a `SyntaxError` for a bad address.
 * @example
 * const client = createWebSocketClient({
 *     url: "wss://api.example.com/live",
 *     parse: (data): unknown => JSON.parse(String(data)),
 *     serialize: (message: { text: string }) => JSON.stringify(message),
 * });
 * client.on("message", (message) => console.log(message));
 * client.getState() // "connecting"
 * client.send({ text: "hi" }) // true, queued until open
 * client.close();
 * client.send({ text: "hi" }) // false
 */
export function createWebSocketClient<
    Incoming = string | ArrayBuffer,
    Outgoing = WebSocketDataType,
>(
    options: CreateWebSocketClientArgumentsType<Incoming, Outgoing>,
): WebSocketClientType<Incoming, Outgoing> {
    const {
        url,
        protocols,
        parse = (data) => data as Incoming,
        serialize = (message) => message as WebSocketDataType,
        maximumQueueSize = 1000,
        getHeartbeat,
        heartbeatInterval = 25_000,
        heartbeatTimeout = 10_000,
        connectTimeout = 10_000,
        baseDelay = 1000,
        maximumDelay = 30_000,
        maximumAttempts = Number.POSITIVE_INFINITY,
        shouldReconnect,
        createSocket = ({ url: address, protocols: names }) =>
            new WebSocket(address, names),
    }: CreateWebSocketClientArgumentsType<Incoming, Outgoing> = options;
    assertDurations({
        heartbeatInterval,
        heartbeatTimeout,
        connectTimeout,
        baseDelay,
        maximumDelay,
    });
    assertCount({
        functionName,
        name: "maximumAttempts",
        value: maximumAttempts,
        minimum: 1,
    });
    assertCount({
        functionName,
        name: "maximumQueueSize",
        value: maximumQueueSize,
        minimum: 0,
    });
    type Events = WebSocketClientEventsType<Incoming>;
    const emitter = createEventEmitter<Events>({ onError: reportUncaught });
    const queue: WebSocketDataType[] = [];
    let state: WebSocketClientStateType = "connecting";
    let socket: WebSocketLikeType | undefined;
    let pending: AbortController | undefined;
    // Goes up whenever a connection or a wait is given up, so that what was
    // started for it can tell that it is late.
    let turn = 0;
    let attempts = 0;
    // The one timer of the current step: connecting, heartbeat or waiting.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stableTimer: ReturnType<typeof setTimeout> | undefined;
    // The end that `shouldReconnect` is being asked about.
    let deciding: WebSocketEndType | undefined;
    // Events wait their turn here: one that a listener causes must not reach
    // the listeners after it before the event that they are all getting.
    const deliveries: (() => void)[] = [];
    let isDelivering = false;

    openConnection();

    return {
        send,
        on: emitter.on,
        getState: () => state,
        reconnect,
        close,
    };

    /** Sends the message, or queues it while the socket is not open. */
    function send(message: Outgoing): boolean {
        if (isClosed()) return false;
        const data = serialize(message);
        // `serialize` may have closed the client.
        if (isClosed()) return false;
        if (socket?.readyState === 1) {
            socket.send(data);
            return true;
        }
        if (queue.length >= maximumQueueSize) return false;
        queue.push(data);

        return true;
    }

    /** Reports whether the client is closed for good. */
    function isClosed(): boolean {
        return state === "closed";
    }

    /** Gives up what is going on and connects at once. */
    function reconnect(): void {
        if (state === "closed") return;
        const previous = state;
        const old = socket;
        const connecting = pending;
        // Called by `shouldReconnect`, the end it got is still to be said.
        const ended = deciding;
        deciding = undefined;
        release();
        old?.close(1000);
        attempts = 0;
        // A constructor that failed has closed the client and said so.
        if (startConnection()) {
            const next = { attempt: 0, delay: 0 };
            if (previous === "open") {
                announceEnd(
                    ended ?? { code: 1000, reason: "", error: undefined },
                    next,
                );
            } else if (ended !== undefined) {
                // It was connecting and still is: the state did not change.
                deliver(() =>
                    emitter.emit("disconnect", { ...ended, reconnect: next }),
                );
            }
        }

        // Last, so that an abort listener finds the client in its new state.
        connecting?.abort(createAbortError("reconnect"));
    }

    /** Closes the client for good. */
    function close({
        code = 1000,
        reason = "",
    }: { code?: number; reason?: string } = {}): void {
        if (state === "closed") return;
        // First, so that a code the socket refuses leaves the client as it was.
        socket?.close(code, reason);
        const connecting = pending;
        release();
        state = "closed";
        announceEnd({ code, reason, error: undefined }, undefined);
        connecting?.abort(createAbortError("close"));
    }

    /** Starts a connection; `false` when it could not be, which closes. */
    function startConnection(): boolean {
        const previous = state;
        try {
            openConnection();
        } catch (error) {
            endConnection({ end: toAbnormalEnd(error), isFinal: true });
            return false;
        }

        if (previous === "waiting") {
            deliver(() => emitter.emit("state", "connecting"));
        }

        return true;
    }

    /** Connects to the address, or asks the `url` function for one first. */
    function openConnection(): void {
        release();
        state = "connecting";
        const mine = turn;
        if (typeof url !== "function") {
            socket = attachSocket(url);
            startConnectTimer();
            return;
        }

        startConnectTimer();
        pending = new AbortController();
        const context = { attempt: attempts, signal: pending.signal };
        Promise.resolve()
            .then(() => (mine === turn ? url(context) : ""))
            .then(
                (address) => {
                    if (mine !== turn) return;
                    try {
                        socket = attachSocket(address);
                    } catch (error) {
                        endConnection({
                            end: toAbnormalEnd(error),
                            isFinal: true,
                        });
                    }
                },
                (error: unknown) => {
                    if (mine === turn) {
                        endConnection({ end: toAbnormalEnd(error) });
                    }
                },
            );
    }

    /** Makes the socket of one connection and listens to it. */
    function attachSocket(
        address: string | URL | WebSocketAddressType,
    ): WebSocketLikeType {
        const target =
            typeof address === "object" && "url" in address
                ? address
                : { url: address };
        const names = target.protocols ?? protocols ?? [];
        const created = createSocket({
            url: String(target.url),
            protocols: typeof names === "string" ? [names] : [...names],
        });
        created.binaryType = "arraybuffer";
        const mine = turn;
        let failure: unknown;
        listen(created, "open", () => {
            if (mine === turn) handleOpen(created);
        });
        listen(created, "message", ({ data }) => {
            if (mine === turn) handleMessage(data);
        });
        // Kept for good: `ws` emits `error` on a socket closed while it
        // connects, which ends a Node process when nothing listens.
        listen(created, "error", ({ error }) => {
            failure = error;
        });
        listen(created, "close", ({ code, reason }) => {
            if (mine === turn) {
                endConnection({ end: { code, reason, error: failure } });
            }
        });

        return created;
    }

    /** Announces the open connection and sends what waited for it. */
    function handleOpen(opened: WebSocketLikeType): void {
        const mine = turn;
        clearTimeout(timer);
        pending = undefined;
        state = "open";
        stableTimer = setTimeout(() => {
            attempts = 0;
        }, stableDuration);
        if (getHeartbeat !== undefined) scheduleHeartbeat();
        deliver(
            () => emitter.emit("state", "open"),
            () => {
                // A `state` listener may have given the connection up.
                if (mine === turn) {
                    emitter.emit("open", { protocol: opened.protocol });
                }
            },
            () => flushQueue(opened, mine),
        );
    }

    /** Sends the queued messages while the socket is still the open one. */
    function flushQueue(opened: WebSocketLikeType, mine: number): void {
        let index = 0;
        while (index < queue.length && mine === turn) {
            if (opened.readyState !== 1) break;
            // A refused message is dropped: kept, it would block the rest.
            try {
                opened.send(queue[index]!);
            } catch (error) {
                reportUncaught(error);
            }

            index += 1;
        }

        // One cut at the end: taking them one by one costs the square.
        queue.splice(0, index);
    }

    /** Parses one received message and announces it. */
    function handleMessage(data: string | ArrayBuffer): void {
        if (getHeartbeat !== undefined) scheduleHeartbeat();
        let message: Incoming | undefined;
        try {
            message = parse(data);
        } catch (error) {
            deliver(() => emitter.emit("invalidMessage", { data, error }));
            return;
        }

        if (message !== undefined) {
            deliver(() =>
                emitter.emit("message", ...([message] as [Events["message"]])),
            );
        }
    }

    /** Sends the heartbeat after the next silence. */
    function scheduleHeartbeat(): void {
        clearTimeout(timer);
        timer = setTimeout(sendHeartbeat, toTimerDelay(heartbeatInterval));
    }

    /** Sends the heartbeat and gives the server its time to answer. */
    function sendHeartbeat(): void {
        const mine = turn;
        try {
            const data =
                socket?.readyState === 1
                    ? serialize(getHeartbeat!())
                    : undefined;
            if (mine !== turn) return;
            // A socket that is closing gets the same time to finish.
            timer = setTimeout(
                () =>
                    endTimedOut(
                        "nothing answered the heartbeat",
                        heartbeatTimeout,
                    ),
                toTimerDelay(heartbeatTimeout),
            );
            if (data !== undefined) socket!.send(data);
        } catch (error) {
            reportUncaught(error);
            if (mine === turn) scheduleHeartbeat();
        }
    }

    /** Gives the connection that is being made its time to open. */
    function startConnectTimer(): void {
        timer = setTimeout(
            () => endTimedOut("the connection did not open", connectTimeout),
            toTimerDelay(connectTimeout),
        );
    }

    /** Ends a connection that took too long, without waiting for its close. */
    function endTimedOut(what: string, duration: number): void {
        const error = new DOMException(
            `${functionName}: ${what} within ${duration} ms`,
            "TimeoutError",
        );
        const connecting = pending;
        endConnection({ end: toAbnormalEnd(error) });
        connecting?.abort(error);
    }

    /** Gives up a connection that ended, and waits for the next or closes. */
    function endConnection({
        end,
        isFinal = false,
    }: {
        end: WebSocketEndType;
        isFinal?: boolean;
    }): void {
        const old = socket;
        release();
        old?.close();
        let ending = end;
        let isRetried = false;
        if (!isFinal) {
            const mine = turn;
            deciding = end;
            try {
                isRetried = shouldReconnect?.(end) ?? !finalCodes.has(end.code);
            } catch (error) {
                ending = { ...end, error };
            }

            deciding = undefined;
            // `shouldReconnect` closed or reconnected the client itself.
            if (mine !== turn) return;
        }
        if (!isRetried || attempts >= maximumAttempts) {
            state = "closed";
            announceEnd(ending, undefined);
            return;
        }

        attempts += 1;
        const delay = getBackoffDelay({
            attempt: attempts,
            baseDelay,
            maximumDelay,
            jitter: "equal",
        });
        state = "waiting";
        timer = setTimeout(startConnection, delay);
        network.addEventListener?.("online", startConnection);
        announceEnd(ending, { attempt: attempts, delay });
    }

    /** Emits the new state and the end; a closed client then lets go. */
    function announceEnd(
        end: WebSocketEndType,
        next: { attempt: number; delay: number } | undefined,
    ): void {
        if (next === undefined) queue.length = 0;
        const current = state;
        deliver(
            () => emitter.emit("state", current),
            () => emitter.emit("disconnect", { ...end, reconnect: next }),
            () => {
                if (next === undefined) emitter.clear();
            },
        );
    }

    /** Runs the steps in turn, after those that are already waiting. */
    function deliver(...steps: (() => void)[]): void {
        deliveries.push(...steps);
        if (isDelivering) return;
        isDelivering = true;
        // The list grows while it is read.
        for (let index = 0; index < deliveries.length; index += 1) {
            deliveries[index]!();
        }

        deliveries.length = 0;
        isDelivering = false;
    }

    /** Forgets the socket, the `url` call, the timers and the listener. */
    function release(): void {
        turn += 1;
        clearTimeout(timer);
        clearTimeout(stableTimer);
        network.removeEventListener?.("online", startConnection);
        socket = undefined;
        pending = undefined;
    }
}

/** Fails for a duration that is not above 0. */
function assertDurations(durations: Record<string, number>): void {
    for (const [name, value] of Object.entries(durations)) {
        assertPositive({ functionName, name, value });
    }
}

/** Throws the error on its own, as `EventTarget` does for a listener. */
function reportUncaught(error: unknown): void {
    queueMicrotask(() => {
        throw error;
    });
}

/** The reason a `url` function gets when the caller gives a connection up. */
function createAbortError(method: string): DOMException {
    return new DOMException(
        `${functionName}: ${method} gave the connection up`,
        "AbortError",
    );
}

/** The end of a connection that gave no close frame. */
function toAbnormalEnd(error: unknown): WebSocketEndType {
    return { code: abnormalCode, reason: "", error };
}

/** Adds a listener that reads the fields of its event. */
function listen(
    socket: WebSocketLikeType,
    type: "open" | "message" | "error" | "close",
    listener: (event: SocketEventType) => void,
): void {
    socket.addEventListener(type, (event) =>
        listener(event as SocketEventType),
    );
}
