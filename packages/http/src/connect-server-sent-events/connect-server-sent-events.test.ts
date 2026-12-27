import { afterEach, describe, expect, it, vi } from "vitest";
import { connectServerSentEvents } from "./connect-server-sent-events.js";
import type {
    ConnectServerSentEventsArgumentsType,
    ServerSentEventReconnectType,
} from "./connect-server-sent-events.type.js";
import type { ServerSentEventResponseErrorType } from "../types/response-error.type.js";

type AnswerType = () => Response | Promise<Response>;

/** A stream response with the given text, closed or broken after it. */
function streamResponse(
    text: string,
    end: "close" | "break" | "stay" = "close",
    cancel: () => void = () => {},
): Response {
    let isSent = false;
    const body = new ReadableStream<Uint8Array>({
        pull(controller) {
            if (!isSent) {
                isSent = true;
                controller.enqueue(new TextEncoder().encode(text));
            } else if (end === "close") controller.close();
            else if (end === "break") controller.error(new TypeError("reset"));
            else return new Promise<void>(() => {});
            return undefined;
        },
        cancel,
    });
    return new Response(body, {
        headers: { "content-type": "text/event-stream" },
    });
}

/** A fetch that gives each answer in turn, then a 204, and keeps the calls. */
function fakeFetch(...answers: AnswerType[]) {
    const calls: { url: string | URL; init: RequestInit; headers: Headers }[] =
        [];
    const fetchResponse = async (url: string | URL, init: RequestInit) => {
        calls.push({ url, init, headers: new Headers(init.headers) });
        const answer = answers[calls.length - 1];
        return answer === undefined
            ? new Response(null, { status: 204 })
            : answer();
    };
    return { calls, fetch: fetchResponse };
}

/** A body in pieces that is not a `ReadableStream`, such as a file stream of Node. */
async function* createChunks(): AsyncGenerator<Uint8Array> {
    yield new TextEncoder().encode("a");
}

/** Connects with short waits and reads the data of every event. */
async function readData(
    arguments_: Partial<ConnectServerSentEventsArgumentsType>,
    data: string[] = [],
): Promise<string[]> {
    for await (const event of connectServerSentEvents({
        url: "http://localhost/events",
        baseDelay: 1,
        maximumDelay: 4,
        ...arguments_,
    })) {
        data.push(event.data);
    }
    return data;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("connectServerSentEvents", () => {
    it("reconnects with the last id until the server answers 204", async () => {
        const { calls, fetch } = fakeFetch(
            () => streamResponse("id: 1\ndata: a\n\n"),
            () => streamResponse("data: b\n\nid: 2\ndata: half", "break"),
            () => streamResponse("id: 3\ndata: c\n\n"),
        );

        await expect(readData({ fetch })).resolves.toEqual(["a", "b", "c"]);
        expect(calls.map((call) => call.headers.get("last-event-id"))).toEqual([
            null,
            "1",
            "1",
            "3",
        ]);
        expect(calls[0]!.headers.get("accept")).toBe("text/event-stream");
        expect(calls[0]!.init.method).toBe("GET");
    });

    it("uses the global fetch and sends the given request", async () => {
        const { calls, fetch } = fakeFetch(() => streamResponse("data: a\n\n"));
        vi.stubGlobal("fetch", fetch);

        await expect(
            readData({
                method: "POST",
                body: "question",
                headers: { accept: "*/*", authorization: "Bearer x" },
                credentials: "include",
                lastEventId: "é",
            }),
        ).resolves.toEqual(["a"]);
        expect(calls).toHaveLength(1);
        expect(calls[0]!.init).toMatchObject({
            method: "POST",
            body: "question",
            credentials: "include",
        });
        expect(Object.fromEntries(calls[0]!.headers)).toEqual({
            accept: "*/*",
            authorization: "Bearer x",
            "last-event-id": "\u00c3\u00a9",
        });
    });

    it("does not send a POST again unless told to", async () => {
        const broken = fakeFetch(() => streamResponse("", "break"));
        await expect(
            readData({ fetch: broken.fetch, method: "POST" }),
        ).rejects.toThrow("reset");
        const busy = fakeFetch(() => new Response(null, { status: 503 }));
        await expect(
            readData({ fetch: busy.fetch, method: "post" }),
        ).rejects.toMatchObject({ status: 503 });

        const { calls, fetch } = fakeFetch(() => streamResponse("data: a\n\n"));
        await expect(
            readData({ fetch, method: "POST", isReconnectEnabled: true }),
        ).resolves.toEqual(["a"]);
        expect(calls).toHaveLength(2);
    });

    it("reads a GET once with reconnects off", async () => {
        const { calls, fetch } = fakeFetch(() => streamResponse("data: a\n\n"));
        await expect(
            readData({ fetch, isReconnectEnabled: false }),
        ).resolves.toEqual(["a"]);
        expect(calls).toHaveLength(1);
    });

    it("waits the server's retry time, then backs off", async () => {
        const reconnects: ServerSentEventReconnectType[] = [];
        const fail = () => {
            throw new TypeError("offline");
        };
        const { fetch } = fakeFetch(
            () => streamResponse("retry: 7\ndata: a\n\n"),
            fail,
            fail,
        );
        await readData({
            fetch,
            baseDelay: 1,
            maximumDelay: 2,
            onReconnect: (reconnect) => reconnects.push(reconnect),
        });

        expect(reconnects.map(({ attempt }) => attempt)).toEqual([1, 2, 3]);
        expect(reconnects[0]).toMatchObject({ delay: 7, error: undefined });
        expect(reconnects[1]!.error).toEqual(new TypeError("offline"));
        // Never shorter than the server asked for, past maximumDelay too.
        expect(reconnects.slice(1).map(({ delay }) => delay)).toEqual([7, 7]);
    });

    it("grows the wait from the server's retry time", async () => {
        const delays: number[] = [];
        const fail = () => {
            throw new TypeError("offline");
        };
        const { fetch } = fakeFetch(
            () => streamResponse("retry: 8\ndata: a\n\n"),
            fail,
            fail,
        );
        await readData({
            fetch,
            maximumDelay: 1000,
            onReconnect: ({ delay }) => delays.push(delay),
        });

        // Half of a backoff is random: 8 to 16, then 16 to 32.
        expect(delays[0]).toBe(8);
        expect(delays[1]).toBeGreaterThanOrEqual(8);
        expect(delays[2]).toBeGreaterThanOrEqual(16);
        expect(delays[2]).toBeLessThanOrEqual(32);
    });

    it.each([
        ["at least 100 ms after no event", "retry: 0\n\n", 100],
        ["as sent after an event", "retry: 0\ndata: a\n\n", 0],
        ["at least 100 ms after an empty stream", "", 100],
    ])("waits %s", async (_name, text, expected) => {
        const delays: number[] = [];
        const { fetch } = fakeFetch(() => streamResponse(text));
        await readData({
            fetch,
            onReconnect: ({ delay }) => delays.push(delay),
        });
        expect(delays).toEqual([expected]);
    });

    it("waits at least 100 ms after a broken stream with no event", async () => {
        const delays: number[] = [];
        const { fetch } = fakeFetch(() => streamResponse("", "break"));
        await readData({
            fetch,
            onReconnect: ({ delay }) => delays.push(delay),
        });
        expect(delays).toEqual([100]);
    });

    it("leaves the body unread when no reconnect is left", async () => {
        const busy = () => new Response("try later", { status: 503 });
        const { fetch } = fakeFetch(busy, busy);
        const consumed: boolean[] = [];
        const error = await readData({
            fetch,
            maximumAttempts: 1,
            onReconnect: ({ error }) =>
                consumed.push(
                    (error as ServerSentEventResponseErrorType).response
                        .bodyUsed,
                ),
        }).catch((e) => e);
        expect(consumed).toEqual([true]);
        await expect(error.response.text()).resolves.toBe("try later");
    });

    it.each(["Bearer a\u0001b", "Bearer a\u007fb"])(
        "makes no request for the header value %j",
        async (authorization) => {
            const { calls, fetch } = fakeFetch();
            await expect(
                readData({ fetch, headers: { authorization } }),
            ).rejects.toThrow(
                new TypeError(
                    "connectServerSentEvents: headers must hold no control character other than tab, received one in authorization",
                ),
            );
            expect(calls).toHaveLength(0);
        },
    );

    it.each(["\r", "\n", "\0"])(
        "does not quote a header value that holds %j",
        async (character) => {
            const authorization = `Bearer a${character}SECRET`;
            const { calls, fetch } = fakeFetch();
            for (const headers of [
                { authorization },
                [["authorization", authorization]] as [string, string][],
            ]) {
                const error = await readData({ fetch, headers }).catch(
                    (e: unknown) => e as Error,
                );
                expect(error).toBeInstanceOf(TypeError);
                expect(String(error)).not.toMatch(/Bearer|SECRET/);
            }
            expect(calls).toHaveLength(0);
        },
    );

    it.each([
        "https://user:SECRET@example.com/events",
        new URL("https://user:SECRET@example.com/events"),
        "/events?token=SECRET",
    ])("does not quote the secrets of the address %s", async (url) => {
        const error = await readData({ url }).catch((e: unknown) => e as Error);
        expect(error).toBeInstanceOf(TypeError);
        expect(String(error)).toContain("/events");
        expect(String(error)).not.toContain("SECRET");
    });

    it("sends a header value with a tab", async () => {
        const { calls, fetch } = fakeFetch();
        await readData({ fetch, headers: { "x-a": "a\tb" } });
        expect(calls).toHaveLength(1);
    });

    it("doubles the wait while it cannot connect", async () => {
        const delays: number[] = [];
        const fail = () => {
            throw new TypeError("offline");
        };
        const { fetch } = fakeFetch(fail, fail, fail);
        await readData({
            fetch,
            baseDelay: 4,
            maximumDelay: 8,
            onReconnect: ({ delay }) => delays.push(delay),
        });

        expect(delays[0]).toBeGreaterThanOrEqual(2);
        expect(delays[0]).toBeLessThanOrEqual(4);
        expect(delays[2]).toBeGreaterThanOrEqual(4);
        expect(delays[2]).toBeLessThanOrEqual(8);
    });

    it("gives up after maximumAttempts in a row", async () => {
        const fail = () => {
            throw new TypeError("offline");
        };
        const { calls, fetch } = fakeFetch(
            fail,
            () => streamResponse("data: a\n\n", "break"),
            fail,
            fail,
            fail,
        );
        const data: string[] = [];
        await expect(
            readData({ fetch, maximumAttempts: 2 }, data),
        ).rejects.toThrow("offline");
        expect(data).toEqual(["a"]);
        expect(calls).toHaveLength(4);
    });

    it.each([408, 425, 429, 500, 502, 503, 504, 529])(
        "tries again after status %s and cancels its body",
        async (status) => {
            const cancel = vi.fn();
            const { calls, fetch } = fakeFetch(
                () => new Response(new ReadableStream({ cancel }), { status }),
                () => streamResponse("data: a\n\n"),
            );
            await expect(readData({ fetch })).resolves.toEqual(["a"]);
            expect(cancel).toHaveBeenCalledTimes(1);
            expect(calls).toHaveLength(3);
        },
    );

    it.each([
        ["a status it does not retry", 401, {}],
        ["a redirect that was not followed", 302, {}],
        ["a status marked final", 503, { finalStatuses: [503] }],
    ])("stops with an error for %s", async (_name, status, more) => {
        const { calls, fetch } = fakeFetch(
            () => new Response("why", { status }),
        );
        const error = await readData({ fetch, ...more }).catch((e) => e);
        expect(error).toMatchObject({
            name: "ServerSentEventResponseError",
            message: `connectServerSentEvents: response must have a 2xx status, received ${status}`,
            status,
        });
        await expect(error.response.text()).resolves.toBe("why");
        expect(calls).toHaveLength(1);
    });

    it("stops with an error for a response that is not a stream", async () => {
        const { calls, fetch } = fakeFetch(() => Response.json({}));
        await expect(readData({ fetch })).rejects.toThrow(
            "connectServerSentEvents: response must have content type text/event-stream, received application/json",
        );
        expect(calls).toHaveLength(1);
    });

    it("gives no events for a 200 without a body", async () => {
        const { fetch } = fakeFetch(
            () =>
                new Response(null, {
                    headers: { "content-type": "text/event-stream" },
                }),
        );
        await expect(readData({ fetch })).resolves.toEqual([]);
    });

    it("reconnects when a connection goes silent", async () => {
        const cancel = vi.fn();
        const errors: unknown[] = [];
        const { fetch } = fakeFetch(
            () => streamResponse("data: a\n\n", "stay", cancel),
            () => new Promise<Response>(() => {}),
            () => streamResponse("data: b\n\n"),
        );
        await expect(
            readData({
                fetch,
                idleTimeout: 20,
                onReconnect: ({ error }) => errors.push(error),
            }),
        ).resolves.toEqual(["a", "b"]);
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(errors.slice(0, 2)).toMatchObject([
            { name: "TimeoutError" },
            { name: "TimeoutError" },
        ]);
    });

    it("cancels the body when the loop is left", async () => {
        const cancel = vi.fn();
        const { calls, fetch } = fakeFetch(() =>
            streamResponse("data: a\n\ndata: b\n\n", "stay", cancel),
        );
        for await (const event of connectServerSentEvents({
            url: "http://localhost",
            fetch,
        })) {
            expect(event.data).toBe("a");
            break;
        }
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(calls).toHaveLength(1);
    });

    it("does not reconnect for an error thrown into the loop", async () => {
        const { calls, fetch } = fakeFetch(() =>
            streamResponse("data: a\n\n", "stay"),
        );
        const events = connectServerSentEvents({
            url: "http://localhost",
            fetch,
        });
        await events.next();
        await expect(events.throw(new Error("mine"))).rejects.toThrow("mine");
        expect(calls).toHaveLength(1);
    });

    it.each([
        ["waiting for the response", () => new Promise<Response>(() => {})],
        ["reading", () => streamResponse("", "stay")],
        [
            "waiting to reconnect",
            () => streamResponse("retry: 60000\n\n", "close"),
        ],
    ])("stops on an abort while %s", async (_name, answer) => {
        const { calls, fetch } = fakeFetch(answer);
        const controller = new AbortController();
        const pending = readData({ fetch, signal: controller.signal });
        await new Promise((resolve) => setTimeout(resolve, 10));
        controller.abort(new Error("stop"));

        await expect(pending).rejects.toThrow("stop");
        expect(calls).toHaveLength(1);
    });

    it("makes no request for a signal that had aborted", async () => {
        const { calls, fetch } = fakeFetch();
        await expect(
            readData({ fetch, signal: AbortSignal.abort() }),
        ).rejects.toMatchObject({ name: "AbortError" });
        expect(calls).toHaveLength(0);
    });

    it("does not reconnect for an event that is too long", async () => {
        const { calls, fetch } = fakeFetch(() =>
            streamResponse("x".repeat(100)),
        );
        await expect(readData({ fetch, maximumEventSize: 10 })).rejects.toThrow(
            /^connectServerSentEvents: an event must be/,
        );
        expect(calls).toHaveLength(1);
    });

    it.each([
        ["a bad address", { url: "not an address" }],
        ["a bad header", { headers: { "a b": "1" } }],
        ["a bad method", { method: "a b" }],
        ["an address without http://", { url: "localhost:3000/events" }],
        ["an ftp address", { url: "ftp://localhost/events" }],
    ])("fails at once, without retrying, for %s", async (_name, more) => {
        const fetchSpy = vi.fn();
        vi.stubGlobal("fetch", fetchSpy);
        await expect(
            readData({ isReconnectEnabled: true, ...more }),
        ).rejects.toThrow(TypeError);
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it.each([
        [{ baseDelay: 0 }, /baseDelay must be a number above 0, received 0/],
        [{ maximumDelay: Number.NaN }, /maximumDelay must be/],
        [{ idleTimeout: -1 }, /idleTimeout must be/],
        [{ maximumAttempts: 0 }, /maximumAttempts must be a whole number/],
        [{ maximumAttempts: 1.5 }, /maximumAttempts must be/],
        [{ maximumEventSize: 0 }, /maximumEventSize must be/],
        [{ body: "x" }, /method must be one that takes a body/],
        [{ lastEventId: "a\nb" }, /lastEventId must be a text with no line/],
        [
            {
                method: "POST",
                body: new ReadableStream(),
                isReconnectEnabled: true,
            },
            /body must be a value that can be sent again/,
        ],
    ])("refuses %j", async (arguments_, message) => {
        const { calls, fetch } = fakeFetch();
        const error = await readData({ fetch, ...arguments_ }).catch((e) => e);
        expect(error).toBeInstanceOf(RangeError);
        expect(error.message).toMatch(message);
        expect(calls).toHaveLength(0);
    });

    it.each(["a\u0001b", "a\u007fb"])(
        "fails for the id %j, which no header holds",
        async (id) => {
            const { calls, fetch } = fakeFetch(() =>
                streamResponse(`id: ${id}\ndata: a\n\n`),
            );
            await expect(readData({ fetch })).rejects.toThrow(
                /^connectServerSentEvents: the last event id must hold no control character/,
            );
            expect(calls).toHaveLength(1);
        },
    );

    it("sends an id with a tab and letters outside ASCII", async () => {
        const { calls, fetch } = fakeFetch(() =>
            streamResponse("id: a\té€\ndata: a\n\n"),
        );
        await expect(readData({ fetch })).resolves.toEqual(["a"]);
        expect(calls).toHaveLength(2);
    });

    it("refuses an async iterable that it could send only once", async () => {
        const { calls, fetch } = fakeFetch();
        await expect(
            readData({
                fetch,
                method: "POST",
                body: createChunks(),
                isReconnectEnabled: true,
            }),
        ).rejects.toThrow(
            new RangeError(
                "connectServerSentEvents: body must be a value that can be sent again, received a stream",
            ),
        );
        expect(calls).toHaveLength(0);
    });

    it.each([
        ["a stream", new ReadableStream()],
        ["an async iterable", createChunks()],
    ])("sends %s when reconnects are off", async (_kind, body) => {
        const { calls, fetch } = fakeFetch(() => streamResponse("data: a\n\n"));
        await expect(
            readData({
                fetch,
                method: "POST",
                body,
                isReconnectEnabled: false,
            }),
        ).resolves.toEqual(["a"]);
        expect(calls[0]!.init).toMatchObject({ body, duplex: "half" });
    });

    it("keeps the server's retry time for a stream that sends none", async () => {
        const delays: number[] = [];
        const { fetch } = fakeFetch(
            () => streamResponse("retry: 8\ndata: a\n\n"),
            () => streamResponse("data: b\n\n"),
        );
        await readData({
            fetch,
            onReconnect: ({ delay }) => delays.push(delay),
        });

        expect(delays).toEqual([8, 8]);
    });
});
