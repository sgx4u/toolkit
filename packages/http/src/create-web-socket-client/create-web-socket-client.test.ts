import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWebSocketClient } from "./create-web-socket-client.js";
import type {
    CreateWebSocketClientArgumentsType,
    WebSocketClientType,
    WebSocketDataType,
    WebSocketEndType,
    WebSocketLikeType,
} from "./create-web-socket-client.type.js";

/** A socket the test drives; it refuses the codes the platform refuses. */
class FakeSocket implements WebSocketLikeType {
    readyState = 0;
    protocol = "";
    binaryType = "blob";
    sent: WebSocketDataType[] = [];
    closed: [number | undefined, string | undefined][] = [];
    onSend: ((data: WebSocketDataType) => void) | undefined;
    private listeners: Record<string, ((event: unknown) => void)[]> = {};

    constructor(
        public url: string,
        public protocols: string[],
    ) {}

    send(data: WebSocketDataType): void {
        this.sent.push(data);
        this.onSend?.(data);
    }

    close(code?: number, reason?: string): void {
        if (
            code !== undefined &&
            code !== 1000 &&
            !(code >= 3000 && code <= 4999)
        ) {
            throw new DOMException("bad code", "InvalidAccessError");
        }
        this.closed.push([code, reason]);
        if (this.readyState < 2) this.readyState = 2;
    }

    addEventListener(type: string, listener: (event: unknown) => void): void {
        (this.listeners[type] ??= []).push(listener);
    }

    dispatch(type: string, event: unknown = {}): void {
        for (const listener of this.listeners[type] ?? []) listener(event);
    }

    open(protocol = ""): void {
        this.readyState = 1;
        this.protocol = protocol;
        this.dispatch("open");
    }

    receive(data: string | ArrayBuffer): void {
        this.dispatch("message", { data });
    }

    end(code = 1006, reason = ""): void {
        this.readyState = 3;
        this.dispatch("close", { code, reason });
    }
}

let sockets: FakeSocket[] = [];

/** Makes a fake socket and remembers it. */
function createSocket({
    url,
    protocols,
}: {
    url: string;
    protocols: string[];
}): FakeSocket {
    const socket = new FakeSocket(url, protocols);
    sockets.push(socket);
    return socket;
}

/** The newest fake socket. */
function latest(): FakeSocket {
    return sockets.at(-1)!;
}

/** A client on fake sockets, with what it emitted. */
function connect(
    options: Partial<
        CreateWebSocketClientArgumentsType<unknown, WebSocketDataType>
    > = {},
) {
    const client = createWebSocketClient<unknown, WebSocketDataType>({
        url: "ws://test",
        createSocket,
        ...options,
    });
    const ends: (WebSocketEndType & {
        reconnect: { attempt: number; delay: number } | undefined;
    })[] = [];
    const states: string[] = [];
    const messages: unknown[] = [];
    client.on("disconnect", (end) => ends.push(end));
    client.on("state", (state) => states.push(state));
    client.on("message", (message) => messages.push(message));
    return { client, ends, states, messages };
}

/** Lets the `url` function run and its address be read. */
function settle(): Promise<unknown> {
    return vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
    sockets = [];
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(1);
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe("connecting", () => {
    it("connects at once with arraybuffer and the protocols", () => {
        const { client } = connect({ protocols: "chat" });

        expect(client.getState()).toBe("connecting");
        expect(latest().protocols).toEqual(["chat"]);
        expect(latest().binaryType).toBe("arraybuffer");
    });

    it("uses the global WebSocket by default", () => {
        const made: unknown[][] = [];
        vi.stubGlobal(
            "WebSocket",
            class extends FakeSocket {
                constructor(url: string, protocols: string[]) {
                    super(url, protocols);
                    made.push([url, protocols]);
                }
            },
        );

        createWebSocketClient({ url: new URL("ws://test/a") }).close();

        expect(made).toEqual([["ws://test/a", []]]);
    });

    it("announces open with the protocol", () => {
        const { client, states } = connect();
        const opened: unknown[] = [];
        client.on("open", (event) => opened.push(event));

        latest().open("chat");

        expect(opened).toEqual([{ protocol: "chat" }]);
        expect(states).toEqual(["open"]);
        expect(client.getState()).toBe("open");
    });

    it("asks the url function for each connection", async () => {
        const contexts: number[] = [];
        connect({
            protocols: ["static"],
            url: ({ attempt }) => {
                contexts.push(attempt);
                return attempt === 0
                    ? "ws://first"
                    : { url: "ws://second", protocols: "own" };
            },
        });
        await settle();
        expect(latest().protocols).toEqual(["static"]);

        latest().end();
        await vi.advanceTimersByTimeAsync(1000);

        expect(contexts).toEqual([0, 1]);
        expect(latest().url).toBe("ws://second");
        expect(latest().protocols).toEqual(["own"]);
    });

    it("retries a url function that throws or rejects", async () => {
        const failure = new Error("no token");
        let calls = 0;
        const { ends } = connect({
            url: () => {
                calls += 1;
                if (calls === 1) throw failure;
                if (calls === 2) return Promise.reject(failure);
                return "ws://test";
            },
        });

        await vi.advanceTimersByTimeAsync(3000);

        expect(ends.map((end) => [end.code, end.error])).toEqual([
            [1006, failure],
            [1006, failure],
        ]);
        expect(sockets).toHaveLength(1);
    });

    it("throws what the constructor throws and leaves no timer", () => {
        const failure = new SyntaxError("bad address");

        expect(() =>
            createWebSocketClient({
                url: "nope",
                createSocket: () => {
                    throw failure;
                },
            }),
        ).toThrow(failure);
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each([false, true])(
        "closes when a later constructor throws (url function: %s)",
        async (isFunction) => {
            const failure = new SyntaxError("bad");
            const remove = vi.fn();
            vi.stubGlobal("addEventListener", vi.fn());
            vi.stubGlobal("removeEventListener", remove);
            let count = 0;
            const { client, ends } = connect({
                url: isFunction ? () => "ws://test" : "ws://test",
                createSocket: (address) => {
                    count += 1;
                    if (count > 1) throw failure;
                    return createSocket(address);
                },
            });
            await settle();
            latest().end();

            await vi.advanceTimersByTimeAsync(1000);

            expect(client.getState()).toBe("closed");
            expect(ends.at(-1)).toEqual({
                code: 1006,
                reason: "",
                error: failure,
                reconnect: undefined,
            });
            expect(remove).toHaveBeenCalled();
            expect(vi.getTimerCount()).toBe(0);
        },
    );

    it("times out a handshake without waiting for the close event", async () => {
        const { ends } = connect({ connectTimeout: 500 });
        const first = latest();

        await vi.advanceTimersByTimeAsync(500);

        expect(first.closed).toHaveLength(1);
        expect(ends[0]?.code).toBe(1006);
        expect((ends[0]?.error as DOMException).name).toBe("TimeoutError");
        first.open();
        first.end(1000);
        expect(ends).toHaveLength(1);
    });

    it("ends the connect timeout once the connection is open", async () => {
        const { client, ends } = connect({ connectTimeout: 500 });
        latest().open();
        await vi.advanceTimersByTimeAsync(1000);

        expect(ends).toEqual([]);
        expect(client.getState()).toBe("open");
    });

    it("times out an address, aborts its signal and drops a late one", async () => {
        let resolve: (url: string) => void = () => {};
        let signal: AbortSignal | undefined;
        const { ends } = connect({
            connectTimeout: 500,
            url: (context) => {
                signal = context.signal;
                return new Promise((done) => (resolve = done));
            },
        });

        await vi.advanceTimersByTimeAsync(500);
        resolve("ws://late");
        await settle();

        expect(signal?.aborted).toBe(true);
        expect((signal?.reason as DOMException).name).toBe("TimeoutError");
        expect(ends).toHaveLength(1);
        expect(sockets).toHaveLength(0);
    });

    it("does not call the url function after a close in the same tick", async () => {
        const url = vi.fn(() => "ws://test");
        const { client } = connect({ url });

        client.close();
        await settle();

        expect(url).not.toHaveBeenCalled();
    });

    it("drops a late address after close", async () => {
        let resolve: (url: string) => void = () => {};
        let signal: AbortSignal | undefined;
        const { client } = connect({
            url: (context) => {
                signal = context.signal;
                return new Promise((done) => (resolve = done));
            },
        });
        await settle();

        client.close();
        resolve("ws://late");
        await settle();

        expect(signal?.aborted).toBe(true);
        expect(sockets).toHaveLength(0);
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe("reconnecting", () => {
    it("waits longer each time, up to the cap", async () => {
        const { ends } = connect({ maximumDelay: 5000 });

        for (let index = 0; index < 5; index += 1) {
            latest().end();
            await vi.advanceTimersByTimeAsync(5000);
        }

        expect(ends.map((end) => end.reconnect?.delay)).toEqual([
            1000, 2000, 4000, 5000, 5000,
        ]);
        expect(ends.map((end) => end.reconnect?.attempt)).toEqual([
            1, 2, 3, 4, 5,
        ]);
    });

    it("waits at least half of the length", () => {
        vi.mocked(Math.random).mockReturnValue(0);
        const { ends, client } = connect();

        latest().end();

        expect(ends[0]?.reconnect?.delay).toBe(500);
        expect(client.getState()).toBe("waiting");
    });

    it("starts the count again only after 5 seconds open", async () => {
        const { ends } = connect();
        latest().end();
        await vi.advanceTimersByTimeAsync(1000);
        latest().open();
        await vi.advanceTimersByTimeAsync(4999);
        latest().end();
        await vi.advanceTimersByTimeAsync(2000);
        latest().open();
        await vi.advanceTimersByTimeAsync(5000);
        latest().end();

        expect(ends.map((end) => end.reconnect?.attempt)).toEqual([1, 2, 1]);
    });

    it("closes after maximumAttempts", async () => {
        const { client, ends } = connect({ maximumAttempts: 2 });

        for (let index = 0; index < 3; index += 1) {
            latest().end();
            await vi.advanceTimersByTimeAsync(5000);
        }

        expect(client.getState()).toBe("closed");
        expect(ends.map((end) => end.reconnect?.attempt)).toEqual([
            1,
            2,
            undefined,
        ]);
        expect(sockets).toHaveLength(3);
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each([1002, 1003, 1007, 1008, 1010, 3003])("stops at %i", (code) => {
        const { client, ends } = connect();

        latest().open();
        latest().end(code, "no");

        expect(client.getState()).toBe("closed");
        expect(ends).toEqual([
            { code, reason: "no", error: undefined, reconnect: undefined },
        ]);
        expect(client.send("x")).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each([1000, 1001, 1006, 1009, 1011, 3000, 4000])(
        "retries after %i",
        (code) => {
            const { client } = connect();

            latest().end(code);

            expect(client.getState()).toBe("waiting");
        },
    );

    it.each([
        [true, 3003, "waiting"],
        [false, 1006, "closed"],
        [undefined, 3003, "closed"],
        [undefined, 1006, "waiting"],
    ])("follows shouldReconnect %s at %i", (answer, code, state) => {
        const { client } = connect({ shouldReconnect: () => answer });

        latest().end(code);

        expect(client.getState()).toBe(state);
    });

    it("keeps maximumAttempts when shouldReconnect says yes", async () => {
        const { client } = connect({
            maximumAttempts: 1,
            shouldReconnect: () => true,
        });

        latest().end();
        await vi.advanceTimersByTimeAsync(1000);
        latest().end();

        expect(client.getState()).toBe("closed");
    });

    it("closes with what shouldReconnect throws", () => {
        const failure = new Error("boom");
        const { client, ends } = connect({
            shouldReconnect: () => {
                throw failure;
            },
        });

        latest().end(4000);

        expect(client.getState()).toBe("closed");
        expect(ends[0]?.error).toBe(failure);
    });

    it("stays closed when shouldReconnect closes the client", () => {
        const { client, ends } = connect({
            shouldReconnect: () => {
                client.close();
                return true;
            },
        });

        latest().end();

        expect(client.getState()).toBe("closed");
        expect(ends).toHaveLength(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each([true, false])(
        "reports the end when shouldReconnect reconnects (open: %s)",
        (isOpen) => {
            const { client, ends, states } = connect({
                shouldReconnect: () => {
                    client.reconnect();
                    return true;
                },
            });
            if (isOpen) latest().open();

            latest().end(4001, "again");

            expect(ends).toEqual([
                {
                    code: 4001,
                    reason: "again",
                    error: undefined,
                    reconnect: { attempt: 0, delay: 0 },
                },
            ]);
            expect(states).toEqual(isOpen ? ["open", "connecting"] : []);
            expect(sockets).toHaveLength(2);
            expect(client.getState()).toBe("connecting");
        },
    );

    it("reports the error of the socket", () => {
        const failure = new Error("refused");
        const { ends } = connect();

        latest().dispatch("error", { error: failure });
        latest().end();

        expect(ends[0]?.error).toBe(failure);
    });

    it("connects at once when a browser goes online", () => {
        let online: (() => void) | undefined;
        const remove = vi.fn(() => (online = undefined));
        vi.stubGlobal("addEventListener", (_: string, listener: () => void) => {
            online = listener;
        });
        vi.stubGlobal("removeEventListener", remove);
        const { client } = connect();
        latest().end();

        online?.();

        expect(sockets).toHaveLength(2);
        expect(client.getState()).toBe("connecting");
        expect(online).toBeUndefined();
    });

    it("removes the online listener on close", () => {
        const add = vi.fn();
        const remove = vi.fn();
        vi.stubGlobal("addEventListener", add);
        vi.stubGlobal("removeEventListener", remove);
        const { client } = connect();
        latest().end();

        client.close();

        expect(remove).toHaveBeenLastCalledWith(
            "online",
            add.mock.calls[0]![1],
        );
    });
});

describe("reconnect", () => {
    it("replaces an open connection and resets the count", async () => {
        const { client, ends, states } = connect();
        latest().end();
        await vi.advanceTimersByTimeAsync(1000);
        latest().open();
        const open = latest();

        client.reconnect();

        expect(open.closed).toEqual([[1000, undefined]]);
        expect(sockets).toHaveLength(3);
        expect(states.at(-1)).toBe("connecting");
        expect(ends.at(-1)).toEqual({
            code: 1000,
            reason: "",
            error: undefined,
            reconnect: { attempt: 0, delay: 0 },
        });
        open.end(1000);
        latest().end();
        expect(ends.at(-1)?.reconnect?.attempt).toBe(1);
    });

    it("ends a wait and replaces a connection that is being made", () => {
        const { client, ends } = connect();
        client.reconnect();
        expect(sockets).toHaveLength(2);
        expect(ends).toHaveLength(0);
        latest().end();

        client.reconnect();

        expect(sockets).toHaveLength(3);
        expect(client.getState()).toBe("connecting");
        expect(vi.getTimerCount()).toBe(1);
    });

    it("aborts the signal of a pending url function", async () => {
        const signals: AbortSignal[] = [];
        const { client } = connect({
            url: ({ signal }) => {
                signals.push(signal);
                return new Promise<string>(() => {});
            },
        });
        await settle();

        client.reconnect();
        await settle();

        expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
    });

    it("does nothing after close", () => {
        const { client } = connect();
        client.close();

        client.reconnect();

        expect(sockets).toHaveLength(1);
        expect(client.getState()).toBe("closed");
    });

    it("says once that the constructor failed", () => {
        let count = 0;
        const { client, ends } = connect({
            createSocket: (address) => {
                count += 1;
                if (count > 1) throw new Error("bad");
                return createSocket(address);
            },
        });
        latest().open();

        client.reconnect();

        expect(ends).toHaveLength(1);
        expect(client.getState()).toBe("closed");
    });
});

describe("sending", () => {
    it("queues until open and sends the open listener's message first", () => {
        const { client } = connect();
        client.on("open", () => client.send("auth"));

        expect(client.send("a")).toBe(true);
        expect(client.send("b")).toBe(true);
        latest().open();
        client.send("c");

        expect(latest().sent).toEqual(["auth", "a", "b", "c"]);
    });

    it("refuses what a full queue cannot take", () => {
        const { client } = connect({ maximumQueueSize: 1 });

        expect(client.send("a")).toBe(true);
        expect(client.send("b")).toBe(false);
        latest().open();

        expect(latest().sent).toEqual(["a"]);
    });

    it("keeps none with a queue size of 0", () => {
        const { client } = connect({ maximumQueueSize: 0 });

        expect(client.send("a")).toBe(false);
        latest().open();
        expect(client.send("b")).toBe(true);
    });

    it("queues while the socket is closing", async () => {
        const { client } = connect();
        latest().open();
        latest().readyState = 2;

        expect(client.send("a")).toBe(true);
        expect(latest().sent).toEqual([]);
        latest().end();
        await vi.advanceTimersByTimeAsync(1000);
        latest().open();

        expect(latest().sent).toEqual(["a"]);
    });

    it("keeps the rest when the socket drops during the flush", async () => {
        const { client } = connect();
        client.send("a");
        client.send("b");
        client.send("c");
        const first = latest();
        first.onSend = () => (first.readyState = 2);
        first.open();
        first.end();
        await vi.advanceTimersByTimeAsync(1000);
        latest().open();

        expect(first.sent).toEqual(["a"]);
        expect(latest().sent).toEqual(["b", "c"]);
    });

    it("serializes inside send and lets the error out", () => {
        const client = createWebSocketClient({
            url: "ws://test",
            createSocket,
            serialize: (message: { n: bigint | number }) =>
                JSON.stringify(message),
        });
        const message = { n: 1 as bigint | number };

        client.send(message);
        message.n = 2;
        latest().open();

        expect(latest().sent).toEqual(['{"n":1}']);
        expect(() => client.send({ n: 1n })).toThrow(TypeError);
    });

    it("takes nothing when serialize closes the client", () => {
        const client: WebSocketClientType<unknown, string> =
            createWebSocketClient({
                url: "ws://test",
                createSocket,
                serialize: (message: string) => {
                    client.close();
                    return message;
                },
            });

        expect(client.send("a")).toBe(false);
    });
});

describe("receiving", () => {
    it("gives the data as it arrived", () => {
        const { messages } = connect();
        const bytes = new ArrayBuffer(2);
        latest().open();

        latest().receive("hi");
        latest().receive(bytes);

        expect(messages).toEqual(["hi", bytes]);
    });

    it("skips undefined and reports what parse throws", () => {
        const failure = new Error("bad");
        const { client, messages } = connect({
            parse: (data) => {
                if (data === "pong") return undefined;
                if (data === "bad") throw failure;
                return String(data).toUpperCase();
            },
        });
        const invalid: unknown[] = [];
        client.on("invalidMessage", (event) => invalid.push(event));
        latest().open();

        for (const data of ["pong", "bad", "ok"]) latest().receive(data);

        expect(messages).toEqual(["OK"]);
        expect(invalid).toEqual([{ data: "bad", error: failure }]);
        expect(client.getState()).toBe("open");
    });

    it("ignores the messages of an old socket", () => {
        const { client, messages } = connect();
        const first = latest();
        first.open();
        client.reconnect();

        first.receive("late");

        expect(messages).toEqual([]);
    });
});

describe("heartbeat", () => {
    const options = {
        getHeartbeat: () => "ping",
        heartbeatInterval: 1000,
        heartbeatTimeout: 500,
    };

    it("is sent after a silence, and an answer keeps the connection", async () => {
        const { client } = connect(options);
        latest().open();
        await vi.advanceTimersByTimeAsync(900);
        latest().receive("x");
        await vi.advanceTimersByTimeAsync(999);
        expect(latest().sent).toEqual([]);

        await vi.advanceTimersByTimeAsync(1);
        latest().receive("pong");
        await vi.advanceTimersByTimeAsync(999);

        expect(latest().sent).toEqual(["ping"]);
        expect(client.getState()).toBe("open");
    });

    it("replaces a connection that does not answer", async () => {
        const { client, ends } = connect(options);
        latest().open();

        await vi.advanceTimersByTimeAsync(1500);

        expect(client.getState()).toBe("waiting");
        expect((ends[0]?.error as DOMException).message).toBe(
            "createWebSocketClient: nothing answered the heartbeat within 500 ms",
        );
        expect(latest().closed).toEqual([[undefined, undefined]]);
    });

    it("gives the full time from the send when the timer is late", async () => {
        const { client } = connect(options);
        latest().open();
        vi.setSystemTime(Date.now() + 60_000);
        await vi.advanceTimersByTimeAsync(1000);

        await vi.advanceTimersByTimeAsync(499);

        expect(client.getState()).toBe("open");
    });

    it("takes an answer that arrives during the send", async () => {
        const { client } = connect(options);
        latest().open();
        latest().onSend = () => latest().receive("pong");

        await vi.advanceTimersByTimeAsync(5000);

        expect(client.getState()).toBe("open");
        expect(latest().sent.length).toBe(5);
    });

    it("replaces a socket that stays closing", async () => {
        const { client } = connect(options);
        latest().open();
        latest().readyState = 2;

        await vi.advanceTimersByTimeAsync(1500);

        expect(latest().sent).toEqual([]);
        expect(client.getState()).toBe("waiting");
    });

    it("reports a heartbeat that cannot be made and tries again", async () => {
        const report = vi
            .spyOn(globalThis, "queueMicrotask")
            .mockImplementation(() => {});
        const getHeartbeat = vi.fn((): string => {
            throw new Error("no");
        });
        const { client } = connect({ ...options, getHeartbeat });
        latest().open();

        await vi.advanceTimersByTimeAsync(2000);

        expect(getHeartbeat).toHaveBeenCalledTimes(2);
        expect(report).toHaveBeenCalledTimes(2);
        expect(client.getState()).toBe("open");
    });

    it("sends nothing when getHeartbeat closes the client", async () => {
        const { client } = connect({
            ...options,
            getHeartbeat: () => {
                client.close();
                return "ping";
            },
        });
        latest().open();

        await vi.advanceTimersByTimeAsync(1000);

        expect(latest().sent).toEqual([]);
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe("close", () => {
    it.each(["connecting", "open", "waiting"])("is final when %s", (state) => {
        const { client, ends, states } = connect({
            getHeartbeat: () => "ping",
        });
        if (state === "open") latest().open();
        if (state === "waiting") latest().end();
        client.send("queued");
        const before = ends.length;

        client.close({ code: 4000, reason: "bye" });
        client.close();
        latest().open();
        latest().end();

        expect(client.getState()).toBe("closed");
        expect(states.at(-1)).toBe("closed");
        expect(ends.slice(before)).toEqual([
            {
                code: 4000,
                reason: "bye",
                error: undefined,
                reconnect: undefined,
            },
        ]);
        expect(client.send("x")).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("closes with 1000 and no reason by default", () => {
        const { client } = connect();

        client.close();

        expect(latest().closed).toEqual([[1000, ""]]);
    });

    it("changes nothing for a code the socket refuses", () => {
        const { client, ends } = connect();
        latest().open();

        expect(() => client.close({ code: 1001 })).toThrow("bad code");

        expect(client.getState()).toBe("open");
        expect(ends).toEqual([]);
    });
});

describe("listeners", () => {
    const names = ["open", "message", "state", "disconnect"] as const;

    it.each(
        names.flatMap((name) => [
            [name, "close" as const],
            [name, "reconnect" as const],
        ]),
    )("may call %s -> %s", async (name, method) => {
        const { client } = connect();
        let isCalled = false;
        client.on(name, () => {
            if (isCalled) return;
            isCalled = true;
            client[method]();
        });
        client.send("a");

        latest().open();
        latest().receive("x");
        latest().end();
        await vi.advanceTimersByTimeAsync(2000);

        expect(isCalled).toBe(true);
        if (method === "close") {
            expect(client.getState()).toBe("closed");
            expect(vi.getTimerCount()).toBe(0);
        } else {
            expect(client.getState()).not.toBe("closed");
        }
    });

    it("does not recurse when a disconnect listener always reconnects", () => {
        const { client } = connect();
        client.on("disconnect", () => client.reconnect());
        latest().open();

        client.reconnect();

        expect(client.getState()).toBe("connecting");
    });

    it("reports a listener that throws as uncaught and goes on", () => {
        const thrown: (() => void)[] = [];
        vi.spyOn(globalThis, "queueMicrotask").mockImplementation((task) => {
            thrown.push(task);
        });
        const failure = new Error("listener");
        const { client } = connect();
        client.on("open", () => {
            throw failure;
        });
        client.send("a");

        latest().open();

        expect(latest().sent).toEqual(["a"]);
        expect(thrown[0]).toThrow(failure);
    });

    it("removes them with the function that on returns", () => {
        const { client } = connect();
        const listener = vi.fn();

        client.on("state", listener)();
        latest().open();

        expect(listener).not.toHaveBeenCalled();
    });
});

describe("arguments", () => {
    it.each([
        "heartbeatInterval",
        "heartbeatTimeout",
        "connectTimeout",
        "baseDelay",
        "maximumDelay",
    ])("refuses a %s that is not above 0", (name) => {
        for (const value of [0, -1, Number.NaN]) {
            expect(() =>
                createWebSocketClient({ url: "ws://test", [name]: value }),
            ).toThrow(
                new RangeError(
                    `createWebSocketClient: ${name} must be a number above 0, received ${value}`,
                ),
            );
        }
    });

    it.each([
        ["maximumAttempts", 0, 1],
        ["maximumAttempts", 1.5, 1],
        ["maximumQueueSize", -1, 0],
        ["maximumQueueSize", Number.NaN, 0],
    ])("refuses %s %s", (name, value, least) => {
        expect(() =>
            createWebSocketClient({ url: "ws://test", [name]: value }),
        ).toThrow(
            `createWebSocketClient: ${name} must be a whole number of ${least} or more, received ${value}`,
        );
    });

    it("takes Infinity everywhere and clamps the timers", async () => {
        const { client } = connect({
            getHeartbeat: () => "ping",
            connectTimeout: Infinity,
            heartbeatInterval: Infinity,
            heartbeatTimeout: Infinity,
            maximumQueueSize: Infinity,
            maximumAttempts: Infinity,
        });
        await vi.advanceTimersByTimeAsync(1_000_000);
        latest().open();
        await vi.advanceTimersByTimeAsync(1_000_000);

        expect(client.getState()).toBe("open");
        expect(latest().sent).toEqual([]);
    });
});

describe("a listener that calls the client", () => {
    it("gives the other listeners the end before the final one", () => {
        const { client } = connect();
        client.on("disconnect", ({ code }) => {
            if (code === 4001) client.close();
        });
        const seen: [number, boolean][] = [];
        client.on("disconnect", ({ code, reconnect }) =>
            seen.push([code, reconnect !== undefined]),
        );
        latest().open();

        latest().end(4001);

        expect(seen).toEqual([
            [4001, true],
            [1000, false],
        ]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("gives every listener open before closed", () => {
        const { client } = connect();
        client.on("state", (state) => {
            if (state === "open") client.close();
        });
        const seen: string[] = [];
        const opened = vi.fn();
        client.on("state", (state) => seen.push(state));
        client.on("open", opened);
        client.send("queued");

        latest().open();

        expect(seen).toEqual(["open", "closed"]);
        expect(opened).not.toHaveBeenCalled();
        expect(latest().sent).toEqual([]);
    });

    it("gives every listener waiting before connecting", () => {
        const { client } = connect();
        client.on("state", (state) => {
            if (state === "waiting") client.reconnect();
        });
        const seen: string[] = [];
        client.on("state", (state) => seen.push(state));
        client.on("disconnect", () => seen.push("disconnect"));

        latest().end();

        expect(seen).toEqual(["waiting", "disconnect", "connecting"]);
        expect(client.getState()).toBe("connecting");
    });

    it("keeps the order for a reconnect from a message listener", () => {
        const { client } = connect();
        client.on("message", (message) => {
            if (message !== "move") return;
            client.reconnect();
            client.send("after");
        });
        const seen: unknown[] = [];
        client.on("message", (message) => seen.push(message));
        client.on("state", (state) => seen.push(state));
        latest().open();

        latest().receive("move");
        latest().open();

        expect(seen).toEqual(["open", "move", "connecting", "open"]);
        expect(latest().sent).toEqual(["after"]);
    });

    it("keeps delivering after a socket refuses a queued message", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const reported: (() => void)[] = [];
        vi.stubGlobal("queueMicrotask", (task: () => void) =>
            reported.push(task),
        );
        const { client, states } = connect();
        client.send("refused");
        latest().onSend = () => {
            throw new TypeError("refused");
        };

        latest().open();
        client.close();

        expect(reported[0]).toThrow("refused");
        expect(states).toEqual(["open", "closed"]);
    });

    it("drops a refused message and sends the others once, in order", async () => {
        const reported: (() => void)[] = [];
        vi.stubGlobal("queueMicrotask", (task: () => void) =>
            reported.push(task),
        );
        const { client } = connect();
        for (const message of ["a", "bad", "b"]) client.send(message);
        const first = latest();
        first.onSend = (data) => {
            if (data === "bad") throw new TypeError("refused");
        };

        first.open();
        client.send("live");
        first.end();
        await vi.advanceTimersByTimeAsync(1000);
        latest().open();

        expect(first.sent).toEqual(["a", "bad", "b", "live"]);
        expect(latest()).not.toBe(first);
        expect(latest().sent).toEqual([]);
        expect(reported).toHaveLength(1);
        expect(reported[0]).toThrow("refused");
    });
});

describe("while no socket exists", () => {
    it("announces connecting on a reconnect during a wait", () => {
        const { client, states } = connect();
        latest().end();

        client.reconnect();

        expect(states).toEqual(["waiting", "connecting"]);
        expect(sockets).toHaveLength(2);
    });

    it("reports an unchecked code of a close during a wait", () => {
        const { client, ends } = connect();
        latest().end();

        client.close({ code: 1001 });

        expect(ends.at(-1)?.code).toBe(1001);
        expect(client.getState()).toBe("closed");
    });

    it("reports an unchecked code while the url is pending", async () => {
        const { client, ends } = connect({
            url: () => new Promise<string>(() => {}),
        });
        await settle();

        client.close({ code: 1001 });

        expect(ends.map((end) => end.code)).toEqual([1001]);
    });
});

describe("an abort listener of the url signal", () => {
    /** A client whose first address never comes, and which reacts to that. */
    function connectPending(react: (client: { close(): void }) => void) {
        let calls = 0;
        const connected = connect({
            connectTimeout: 500,
            url: ({ signal }) => {
                calls += 1;
                if (calls > 1) return "ws://test";
                signal.addEventListener("abort", () => react(connected.client));
                return new Promise<string>(() => {});
            },
        });
        return connected;
    }

    it("can close during a reconnect", async () => {
        const { client } = connectPending((self) => self.close());
        await settle();

        client.reconnect();
        await settle();

        expect(client.getState()).toBe("closed");
        expect(sockets).toHaveLength(0);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("can close on a connect timeout", async () => {
        const { client } = connectPending((self) => self.close());

        await vi.advanceTimersByTimeAsync(500);

        expect(client.getState()).toBe("closed");
        expect(vi.getTimerCount()).toBe(0);
    });

    it("cannot revive a client that is closing", async () => {
        const { client } = connectPending(() => client.reconnect());
        await settle();

        client.close();
        await settle();

        expect(client.getState()).toBe("closed");
        expect(sockets).toHaveLength(0);
        expect(vi.getTimerCount()).toBe(0);
    });
});
