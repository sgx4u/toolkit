import {
    afterEach,
    beforeEach,
    describe,
    expect,
    expectTypeOf,
    it,
    vi,
} from "vitest";
import { createFetchClient } from "../index.js";
import type { FetchClientOptionsType, FetchHookType } from "../index.js";

type ReplyType = Response | Error | "stall" | (() => Response);

/** A `fetch` that gives the replies in turn and repeats the last one. */
function stub(...replies: ReplyType[]) {
    const sent: { url: string; init: RequestInit; headers: Headers }[] = [];
    const fetch = vi.fn((url: string, init: RequestInit): Promise<Response> => {
        sent.push({ url, init, headers: new Headers(init.headers) });
        const reply =
            replies[Math.min(sent.length, replies.length) - 1] ?? "stall";
        if (reply === "stall") {
            return new Promise((_resolve, reject) => {
                init.signal!.addEventListener("abort", () =>
                    reject(init.signal!.reason as Error),
                );
            });
        }
        if (reply instanceof Error) return Promise.reject(reply);

        return Promise.resolve(
            typeof reply === "function" ? reply() : reply.clone(),
        );
    });

    return { fetch, sent };
}

function client(replies: ReplyType[], options: FetchClientOptionsType = {}) {
    const server = stub(...replies);

    return {
        ...server,
        api: createFetchClient({
            base: "https://api.example.com/v1",
            fetch: server.fetch,
            ...options,
        }),
    };
}

/** What a call rejects with, once every timer has run. */
async function settle(promise: Promise<unknown>): Promise<unknown> {
    const outcome = promise.then(
        (value) => ({ value }),
        (error: unknown) => ({ error }),
    );
    await vi.runAllTimersAsync();
    const result = await outcome;

    return "value" in result ? result.value : result.error;
}

/** `undefined`, as a caller without `exactOptionalPropertyTypes` passes it. */
const unset = undefined as never;
const ok = () => Response.json("ok");
const status = (code: number, headers: Record<string, string> = {}) =>
    new Response(null, { status: code, headers });
const networkError = () =>
    new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });

beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe("createFetchClient request", () => {
    it("builds the URL, method and JSON body", async () => {
        const { api, sent } = client([ok]);
        await api({
            path: "/users/:id",
            pathParameters: { id: "a/b" },
            query: { page: 2 },
        });
        await api({ path: "users", method: "patch", json: { a: 1 } });

        expect(sent[0]!.url).toBe(
            "https://api.example.com/v1/users/a%2Fb?page=2",
        );
        expect(sent[0]!.init.method).toBe("GET");
        expect(sent[0]!.headers.get("accept")).toBe("application/json");
        expect(sent[0]!.init.body).toBeUndefined();
        expect(sent[1]!.init.method).toBe("PATCH");
        expect(sent[1]!.init.body).toBe('{"a":1}');
        expect(sent[1]!.headers.get("content-type")).toBe("application/json");
    });

    it("merges headers, query, init and hooks without changing them", async () => {
        const order: string[] = [];
        const hook = (name: string): FetchHookType => ({
            onRequest: () => void order.push(name),
        });
        const headers = Object.freeze({
            "X-Client": "a",
            "X-Both": "client",
            "X-Gone": "a",
        });
        const query = Object.freeze({ a: "1", b: "1", list: ["x", "y"] });
        const hooks = Object.freeze([hook("client")]);
        const init = Object.freeze({
            cache: "no-store" as const,
            redirect: "error" as const,
        });
        const { api, sent } = client([ok], {
            headers,
            query,
            hooks,
            init,
            arrayFormat: "comma",
        });
        const request = Object.freeze({
            headers: Object.freeze({ "x-both": "call", "x-gone": undefined }),
            query: Object.freeze({ b: "2", a: undefined }),
            init: Object.freeze({ redirect: "follow" as const }),
            hooks: Object.freeze([hook("call")]),
        });
        await api(request);

        expect(sent[0]!.url).toBe("https://api.example.com/v1?b=2&list=x,y");
        expect(sent[0]!.headers.get("x-client")).toBe("a");
        expect(sent[0]!.headers.get("x-both")).toBe("call");
        expect(sent[0]!.headers.has("x-gone")).toBe(false);
        expect(sent[0]!.init).toMatchObject({
            cache: "no-store",
            redirect: "follow",
        });
        expect(order).toEqual(["client", "call"]);
    });

    it("keeps the client settings that a call gives as undefined", async () => {
        const failing = client([status(503)], {
            maximumAttempts: 1,
            baseDelay: 0,
        });
        await settle(failing.api({ maximumAttempts: unset }));
        expect(failing.fetch).toHaveBeenCalledOnce();

        const sized = client([ok], { maximumSize: 2 });
        await expect(sized.api({ maximumSize: unset })).rejects.toMatchObject({
            details: { reason: "too-large" },
        });

        const timed = client(["stall"], { timeout: 50, maximumAttempts: 1 });
        const started = Date.now();
        await expect(
            settle(timed.api({ timeout: unset })),
        ).resolves.toMatchObject({ name: "TimeoutError" });
        expect(Date.now() - started).toBe(50);

        const accepting = client([Response.json("moved", { status: 404 })], {
            acceptStatus: (code) => code < 500,
        });
        await expect(accepting.api({ acceptStatus: unset })).resolves.toBe(
            "moved",
        );

        const written = client([ok], {
            arrayFormat: "comma",
            nested: "bracket",
            init: { credentials: "include" },
        });
        await written.api({
            query: { a: [1, 2], f: { b: 3 } },
            arrayFormat: unset,
            nested: unset,
            init: { credentials: unset },
        });
        expect(written.sent[0]!.url).toBe(
            "https://api.example.com/v1?a=1,2&f%5Bb%5D=3",
        );
        expect(written.sent[0]!.init.credentials).toBe("include");
    });

    it("takes headers as Headers or pairs, and keeps a given type", async () => {
        const { api, sent } = client([ok], {
            headers: new Headers({ accept: "text/plain", "x-a": "1" }),
        });
        await api({
            method: "POST",
            json: 1,
            headers: [
                ["x-a", "2"],
                ["x-a", "3"],
                ["content-type", "application/ld+json"],
            ],
        });

        expect(sent[0]!.headers.get("x-a")).toBe("2, 3");
        expect(sent[0]!.headers.get("accept")).toBe("text/plain");
        expect(sent[0]!.headers.get("content-type")).toBe(
            "application/ld+json",
        );
    });

    it("uses a full URL of the same origin as written", async () => {
        const { api, sent } = client([ok], {
            query: { page: 1, key: "k" },
        });
        await api({ path: "https://API.example.com:443/next?page=2" });
        await api({
            path: "https://api.example.com/next?a=%20",
            query: { b: 1 },
        });
        await api({
            path: "https://api.example.com/x?a=1",
            query: { page: undefined, key: undefined },
        });

        expect(sent.map(({ url }) => url)).toEqual([
            "https://API.example.com:443/next?page=2&key=k",
            "https://api.example.com/next?a=%20&page=1&key=k&b=1",
            "https://api.example.com/x?a=1",
        ]);
    });

    it.each(["https://a.com", undefined])(
        "does not add a client name that a relative path holds, base %s",
        async (base) => {
            const send = vi.fn(async () => Response.json(1));
            const api = createFetchClient({
                ...(base === undefined ? {} : { base }),
                query: { k: "1", page: 1 },
                fetch: send,
            });

            await api({ path: "/x?k=2" });

            expect(send).toHaveBeenCalledWith(
                `${base ?? ""}/x?k=2&page=1`,
                expect.anything(),
            );
        },
    );

    it("does not add a name that a full URL holds with brackets", async () => {
        const { api, sent } = client([ok], {
            arrayFormat: "bracket",
            nested: "bracket",
            query: { ids: [1, 2], filter: { a: 1 }, page: 1 },
        });
        const path =
            "https://api.example.com/u?ids%5B%5D=1&filter[a]=1&page%5Bsize%5D=2";
        await api({ path });

        // A plain value is another name than `page[size]`.
        expect(sent[0]!.url).toBe(`${path}&page=1`);
    });

    it.each([
        "https://evil.com/x",
        "http://api.example.com/x",
        "https://api.example.com.evil.com/x",
        "https://api.example.com@evil.com/x",
        "https:\t//evil.com/x",
        "HTTPS:evil.com",
        // A browser page reads these as relative to its own host.
        "https:/api.example.com/x",
        "https:api.example.com/x",
        "https:\\\\api.example.com/x",
        "file:///etc/passwd",
    ])("refuses the other origin %j", async (path) => {
        const { api, fetch } = client([ok]);

        await expect(api({ path })).rejects.toThrow(RangeError);
        expect(fetch).not.toHaveBeenCalled();
    });

    it.each([
        "//evil.com",
        "\\\\evil.com",
        " https://evil.com",
        "@evil.com",
        ".evil.com",
        "users:search",
        "ht\ttps://evil.com",
    ])("keeps %j on the host of base", async (path) => {
        const { api, sent } = client([ok]);
        await api({ path });

        expect(new URL(sent[0]!.url).host).toBe("api.example.com");
    });

    it("passes path as written without a base", async () => {
        const { api, sent } = client([ok], { base: "" });
        await api({ path: "//cdn.example.com/a b" });
        await api({ path: "/users/:id", pathParameters: { id: 7 } });
        await api({ path: "https://a.com/x#top", query: { q: 1 } });
        await api({ path: "//a.com/x", query: { q: 1 } });

        expect(sent.map(({ url }) => url)).toEqual([
            "//cdn.example.com/a b",
            "/users/7",
            "https://a.com/x?q=1#top",
            "//a.com/x?q=1",
        ]);
        await expect(
            api({ path: "//a.com/:id", pathParameters: { id: 1 } }),
        ).rejects.toThrow("path must have no origin");
        await expect(
            api({ path: "https://a.com/:id", pathParameters: { id: 1 } }),
        ).rejects.toThrow(RangeError);
    });

    it("refuses a full URL next to a relative base", async () => {
        const { api } = client([ok], { base: "/api" });

        await expect(api({ path: "https://a.com/x" })).rejects.toThrow(
            "base is relative",
        );
    });

    it("looks up the global fetch at each call", async () => {
        const api = createFetchClient();
        vi.stubGlobal("fetch", async (url: string) => Response.json({ url }));

        await expect(api({ path: "https://a.com/x" })).resolves.toEqual({
            url: "https://a.com/x",
        });
    });

    it.each([
        [{ method: "POST", json: 1, body: "a" }, "body must be left out"],
        [{ json: 1 }, "received GET with a body"],
        [{ method: "head", body: "a" }, "received HEAD with a body"],
        [{ method: "POST", json: 1n }, "json must be a value"],
        [{ method: "POST", json: () => 1 }, "json must be a value"],
    ])("rejects the mistake %#", async (request, message) => {
        const { api, fetch } = client([ok]);

        await expect(api(request)).rejects.toThrow(message);
        await expect(api(request)).rejects.toThrow(RangeError);
        expect(fetch).not.toHaveBeenCalled();
    });

    it("calls the fetch option with no this, as a browser's fetch needs", async () => {
        // A browser's fetch refuses any `this` but the global object.
        const api = createFetchClient({
            fetch: function (this: unknown) {
                return this === undefined
                    ? Promise.resolve(ok())
                    : Promise.reject(new TypeError("Illegal invocation"));
            },
        });

        await expect(api({})).resolves.toBe("ok");
    });

    it("sends no body for an undefined json or a null body", async () => {
        const { api, sent } = client([ok]);
        await api({ json: undefined });
        await api({ body: null });

        expect(sent.every(({ init }) => init.body === undefined)).toBe(true);
    });

    it.each([
        { timeout: 0 },
        { timeout: Number.NaN },
        { totalTimeout: -1 },
        { maximumAttempts: 0 },
        { maximumAttempts: 1.5 },
        { baseDelay: -1 },
        { maximumDelay: Number.NaN },
        { maximumRetryAfter: -1 },
        { maximumSize: Number.NaN },
    ])("refuses %j in the client and in a call", async (settings) => {
        const { api } = client([ok]);

        expect(() => createFetchClient(settings)).toThrow(RangeError);
        await expect(api(settings)).rejects.toThrow(/^createFetchClient: /);
    });

    it("takes Infinity where a limit may be left out", async () => {
        const { api } = client([ok], {
            timeout: Infinity,
            totalTimeout: Infinity,
            maximumAttempts: Infinity,
            maximumSize: Infinity,
        });

        await expect(api({})).resolves.toBe("ok");
    });
});

describe("createFetchClient response", () => {
    it("reads each form of the body", async () => {
        const { api } = client([
            () =>
                new Response('{"a":1}', {
                    headers: { "content-type": "text/html" },
                }),
        ]);

        await expect(api({})).resolves.toEqual({ a: 1 });
        await expect(api({ as: "text" })).resolves.toBe('{"a":1}');
        await expect(api({ as: "bytes" })).resolves.toHaveLength(7);
        const blob = await api({ as: "blob" });
        expect(blob.type).toBe("text/html");
        expect(blob.size).toBe(7);
        const response = await api({ as: "response" });
        expect(response.bodyUsed).toBe(false);
        await expect(response.json()).resolves.toEqual({ a: 1 });
    });

    it.each([
        ["204", () => status(204)],
        ["an empty 200", () => new Response("")],
    ])("gives undefined for %s", async (_name, reply) => {
        const { api } = client([reply]);

        await expect(api({})).resolves.toBeUndefined();
        await expect(api({ method: "HEAD" })).resolves.toBeUndefined();
        await expect(api({ as: "blob" })).resolves.toHaveProperty("size", 0);
    });

    it("passes one argument to parse and its error through", async () => {
        const { api, fetch } = client([ok]);
        const parse = vi.fn(async (value: unknown) => `${String(value)}!`);
        const failure = new TypeError("fetch failed");

        await expect(api({ parse })).resolves.toBe("ok!");
        expect(parse.mock.calls[0]).toHaveLength(1);
        await expect(
            api({
                parse: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("refuses a body that is not JSON, and does not retry", async () => {
        const page = `<html>${"x".repeat(300)}`;
        const { api, fetch } = client([new Response(page)]);
        const error = await settle(api({ query: { token: "secret" } }));

        expect(error).toMatchObject({
            name: "ResponseBodyError",
            message:
                "GET https://api.example.com/v1: the response body is not JSON (status 200)",
            details: {
                reason: "invalid-json",
                status: 200,
                preview: page.slice(0, 200),
            },
        });
        expect(fetch).toHaveBeenCalledOnce();
    });

    it("limits the size of the body and reports progress", async () => {
        const { api, fetch } = client([() => new Response('"abc"')], {
            maximumSize: 5,
        });
        const onProgress = vi.fn();

        await expect(api({ onProgress })).resolves.toBe("abc");
        expect(onProgress).toHaveBeenLastCalledWith({
            loaded: 5,
            total: undefined,
        });
        await expect(api({ maximumSize: 4 })).rejects.toMatchObject({
            details: { reason: "too-large", maximumSize: 4 },
        });
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("does not retry what onProgress or acceptStatus throws", async () => {
        const { api, fetch } = client([ok]);
        const throwNetworkError = () => {
            throw networkError();
        };

        await expect(api({ onProgress: throwNetworkError })).rejects.toThrow(
            "fetch failed",
        );
        await expect(api({ acceptStatus: throwNetworkError })).rejects.toThrow(
            "fetch failed",
        );
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("cancels the body when acceptStatus throws", async () => {
        const cancel = vi.fn();
        const failure = new Error("boom");
        const { api } = client([
            () => new Response(new ReadableStream({ cancel })),
        ]);

        await expect(
            api({
                acceptStatus: () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);
        expect(cancel).toHaveBeenCalledOnce();
    });

    it("lets acceptStatus decide what succeeds", async () => {
        const { api } = client([Response.json("moved", { status: 404 })]);

        await expect(api({ acceptStatus: () => true })).resolves.toBe("moved");
    });
});

describe("createFetchClient refused status", () => {
    it("rejects with an HttpError that names no secret", async () => {
        const server = stub(
            Response.json({ title: "No user" }, { status: 404 }),
        );
        const api = createFetchClient({ fetch: server.fetch });
        const error = await settle(
            api({
                path: "https://user:pass@api.example.com/v1/users/7?key=s#t",
            }),
        );

        expect(error).toMatchObject({
            name: "HttpError",
            message: "GET https://api.example.com/v1/users/7: 404 Not Found",
            status: 404,
            statusText: "Not Found",
            details: { title: "No user" },
            headers: { "content-type": "application/json" },
        });
    });

    it.each([
        ["text", new Response("nope", { status: 400 }), "nope"],
        ["nothing", new Response(null, { status: 400 }), undefined],
        ["JSON null", new Response("null", { status: 400 }), null],
        ["JSON false", new Response("false", { status: 400 }), false],
        [
            "a large body",
            new Response("x".repeat(1024 * 1024 + 1), { status: 400 }),
            undefined,
        ],
    ])("gives %s as details", async (_name, reply, details) => {
        const { api } = client([reply]);

        await expect(api({})).rejects.toHaveProperty("details", details);
    });

    it("keeps an error body that is above maximumSize", async () => {
        const { api } = client([new Response("long text", { status: 404 })], {
            maximumSize: 2,
        });

        await expect(api({})).rejects.toMatchObject({ details: "long text" });
    });

    it("keeps the status for a broken or stalled error body", async () => {
        const broken = () =>
            new Response(
                new ReadableStream({
                    pull: (controller) => controller.error(new Error("cut")),
                }),
                { status: 500 },
            );
        const stalled = () =>
            new Response(new ReadableStream(), {
                status: 400,
                statusText: "Nope",
            });
        const { api } = client([broken, stalled], { maximumAttempts: 1 });

        await expect(settle(api({}))).resolves.toMatchObject({
            status: 500,
            details: undefined,
        });
        await expect(settle(api({}))).resolves.toMatchObject({
            status: 400,
            statusText: "Nope",
            details: undefined,
        });
    });
});

describe("createFetchClient stalled error body", () => {
    it("rejects with the total time or the signal when they end first", async () => {
        const { api } = client([
            () => new Response(new ReadableStream(), { status: 400 }),
        ]);

        await expect(settle(api({ totalTimeout: 100 }))).resolves.toMatchObject(
            { name: "TimeoutError" },
        );

        const controller = new AbortController();
        setTimeout(() => controller.abort("stop"), 100);
        await expect(settle(api({ signal: controller.signal }))).resolves.toBe(
            "stop",
        );
    });
});

describe("createFetchClient retries", () => {
    it("sends a GET again after a retryable status", async () => {
        const { api, fetch } = client([status(503), status(503), ok()]);
        const onRetry = vi.fn();

        await expect(settle(api({ hooks: [{ onRetry }] }))).resolves.toBe("ok");
        expect(fetch).toHaveBeenCalledTimes(3);
        expect(onRetry.mock.calls.map(([event]) => event)).toMatchObject([
            { attempt: 1, delay: 250, method: "GET" },
            { attempt: 2, delay: 500 },
        ]);
    });

    it.each([
        [{ method: "POST" }, 1],
        [{ method: "POST", headers: { "Idempotency-Key": "k" } }, 3],
        [{ method: "POST", isIdempotent: true }, 3],
        [{ method: "GET", isIdempotent: false }, 1],
        [{ method: "DELETE" }, 3],
        [{ method: "PUT", maximumAttempts: 2 }, 2],
    ])("sends %j %i times", async (request, times) => {
        const { api, fetch } = client([status(503)]);

        await expect(settle(api(request))).resolves.toMatchObject({
            status: 503,
        });
        expect(fetch).toHaveBeenCalledTimes(times);
    });

    it("sees an Idempotency-Key that a hook added", async () => {
        const { api, fetch } = client([status(503)], {
            hooks: [
                {
                    onRequest: ({ headers }) =>
                        headers.set("idempotency-key", "k"),
                },
            ],
        });

        await settle(api({ method: "POST" }));
        expect(fetch).toHaveBeenCalledTimes(3);
    });

    it("sends a stream body once, and FormData again as it is", async () => {
        const { api, fetch, sent } = client([status(503)]);
        const stream = new ReadableStream();
        await settle(api({ method: "PUT", body: stream }));
        expect(fetch).toHaveBeenCalledOnce();
        expect(sent[0]!.init).toHaveProperty("duplex", "half");

        const form = new FormData();
        form.set("a", "1");
        await settle(api({ method: "PUT", body: form }));
        expect(fetch).toHaveBeenCalledTimes(4);
        expect(sent.slice(1).every(({ init }) => init.body === form)).toBe(
            true,
        );
    });

    it("retries a network error and not another one", async () => {
        const first = client([networkError(), ok()]);
        await expect(settle(first.api({}))).resolves.toBe("ok");

        const failure = new TypeError("bad header");
        const second = client([failure]);
        await expect(settle(second.api({}))).resolves.toBe(failure);
        expect(second.fetch).toHaveBeenCalledOnce();
    });

    it("waits at least what Retry-After asks for", async () => {
        const { api, fetch } = client([
            status(503, { "retry-after": "2" }),
            ok(),
        ]);
        const call = api({});
        await vi.advanceTimersByTimeAsync(2249);
        expect(fetch).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(1);

        await expect(call).resolves.toBe("ok");
    });

    it("reads a Retry-After date, and the rate-limit headers of a 429", async () => {
        vi.setSystemTime(Date.UTC(1994, 10, 6, 8, 49, 0));
        const onRetry = vi.fn();
        const { api } = client(
            [
                status(503, {
                    "retry-after": "Sun, 06 Nov 1994 08:49:05 GMT",
                }),
                status(429, { "x-ratelimit-reset-requests": "3s" }),
                ok(),
            ],
            { hooks: [{ onRetry }] },
        );

        await settle(api({}));
        expect(onRetry.mock.calls.map(([event]) => event.delay)).toEqual([
            5250, 3500,
        ]);
    });

    it.each([
        ["a 429 that says no time", status(429)],
        ["an unreadable Retry-After", status(503, { "retry-after": "soon" })],
    ])("backs off as usual after %s", async (_name, reply) => {
        const onRetry = vi.fn();
        const { api } = client([reply, ok()], { hooks: [{ onRetry }] });

        await expect(settle(api({}))).resolves.toBe("ok");
        expect(onRetry).toHaveBeenCalledWith(
            expect.objectContaining({ delay: 250 }),
        );
    });

    it("rejects at once when the server asks for too long", async () => {
        const { api, fetch } = client([status(429, { "retry-after": "3600" })]);

        await expect(api({})).rejects.toMatchObject({ status: 429 });
        expect(fetch).toHaveBeenCalledOnce();
    });

    it("caps the backoff at maximumDelay", async () => {
        const { api, fetch } = client([status(503), ok], {
            baseDelay: 1000,
            maximumDelay: 100,
        });
        const result = api({});
        await vi.advanceTimersByTimeAsync(100);

        expect(fetch).toHaveBeenCalledTimes(2);
        await expect(result).resolves.toBe("ok");
    });

    it("rejects at once above a maximumRetryAfter of its own", async () => {
        const { api, fetch } = client([status(429, { "retry-after": "2" })], {
            maximumRetryAfter: 1000,
        });

        await expect(api({})).rejects.toMatchObject({ status: 429 });
        expect(fetch).toHaveBeenCalledOnce();
    });

    it("rejects at once for a wait that no timer can hold", async () => {
        const thirtyDays = String(30 * 24 * 60 * 60);
        const { api, fetch } = client(
            [status(429, { "retry-after": thirtyDays }), ok],
            { maximumRetryAfter: Infinity },
        );
        const result = api({}).catch((error: unknown) => error);
        await vi.advanceTimersByTimeAsync(2_147_483_647);

        expect(fetch).toHaveBeenCalledOnce();
        await expect(result).resolves.toMatchObject({ status: 429 });
    });

    it("rejects at once when the wait passes the total time", async () => {
        const first = client([status(503, { "retry-after": "5" })]);
        await expect(first.api({ totalTimeout: 4000 })).rejects.toMatchObject({
            status: 503,
        });

        const failure = networkError();
        const second = client([failure]);
        await expect(second.api({ totalTimeout: 100 })).rejects.toBe(failure);
        expect(second.fetch).toHaveBeenCalledOnce();
    });
});

describe("createFetchClient time and abort", () => {
    it("retries a try that ran out of time", async () => {
        const { api, fetch } = client(["stall", ok()], { timeout: 1000 });

        await expect(settle(api({}))).resolves.toBe("ok");
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("rejects with a TimeoutError after the last try", async () => {
        const { api, fetch } = client(["stall"]);

        await expect(settle(api({}))).resolves.toHaveProperty(
            "name",
            "TimeoutError",
        );
        expect(fetch).toHaveBeenCalledTimes(3);
    });

    it("retries a body that stalls", async () => {
        const { api, fetch } = client(
            [() => new Response(new ReadableStream()), ok()],
            { timeout: 1000 },
        );

        await expect(settle(api({}))).resolves.toBe("ok");
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("does not retry after the total time", async () => {
        const { api, fetch } = client(["stall"], { totalTimeout: 1000 });

        await expect(settle(api({}))).resolves.toHaveProperty(
            "name",
            "TimeoutError",
        );
        expect(fetch).toHaveBeenCalledOnce();
    });

    it("counts hook time in the try and sends nothing after it", async () => {
        const { api, fetch } = client([ok], {
            timeout: 10,
            maximumAttempts: 1,
            hooks: [
                {
                    onRequest: () =>
                        new Promise((resolve) => setTimeout(resolve, 50)),
                },
            ],
        });

        await expect(settle(api({}))).resolves.toHaveProperty(
            "name",
            "TimeoutError",
        );
        expect(fetch).not.toHaveBeenCalled();
    });

    it.each([
        ["a send", ["stall"] as ReplyType[], {}],
        ["a wait", [status(503)], {}],
        [
            "a body read",
            [() => new Response(new ReadableStream())] as ReplyType[],
            {},
        ],
        [
            "a hook",
            [ok] as ReplyType[],
            { hooks: [{ onRequest: () => new Promise<void>(() => {}) }] },
        ],
    ])(
        "rejects with the reason when aborted during %s",
        async (_n, replies, options) => {
            for (const where of ["client", "call"] as const) {
                const controller = new AbortController();
                const signal = { signal: controller.signal };
                const { api } = client(replies, {
                    ...options,
                    ...(where === "client" ? signal : {}),
                });
                const reason = new Error("left the page");
                const outcome = api(
                    where === "call"
                        ? { ...signal, onProgress: () => {} }
                        : { signal: new AbortController().signal },
                ).catch((error: unknown) => error);
                await vi.advanceTimersByTimeAsync(10);
                controller.abort(reason);

                await expect(outcome).resolves.toBe(reason);
            }
        },
    );

    it("sends nothing when already aborted", async () => {
        const { api, fetch } = client([ok]);

        await expect(
            api({ signal: AbortSignal.abort(new Error("gone")) }),
        ).rejects.toThrow("gone");
        expect(fetch).not.toHaveBeenCalled();
    });

    it("cancels a response that a fetch gives after the abort", async () => {
        const cancel = vi.fn();
        const controller = new AbortController();
        const { api } = client([], {
            fetch: async () => {
                await new Promise((resolve) => setTimeout(resolve, 50));

                return new Response(new ReadableStream({ cancel }));
            },
        });
        const call = api({ as: "response", signal: controller.signal });
        controller.abort("stop");

        await expect(settle(call)).resolves.toBe("stop");
        expect(cancel).toHaveBeenCalledOnce();
    });

    it("leaves the body of a response to the signal only", async () => {
        const controller = new AbortController();
        const { api, sent } = client([ok]);
        await api({ as: "response", signal: controller.signal, timeout: 10 });
        await vi.advanceTimersByTimeAsync(100);

        expect(sent[0]!.init.signal!.aborted).toBe(false);
        controller.abort();
        expect(sent[0]!.init.signal!.aborted).toBe(true);
    });
});

describe("createFetchClient hooks", () => {
    it("gives every send fresh headers", async () => {
        const seen: (string | null)[] = [];
        const { api } = client([status(503), ok()], {
            hooks: [
                {
                    onRequest: ({ headers }) => {
                        seen.push(headers.get("x-try"));
                        headers.set("x-try", "set");
                    },
                },
            ],
        });
        await settle(api({}));

        expect(seen).toEqual([null, null]);
    });

    it("sends again once per call when asked, for any method", async () => {
        const seen: boolean[] = [];
        const cancel = vi.fn();
        const { api, fetch } = client(
            [() => new Response(new ReadableStream({ cancel })), ok()],
            {
                maximumAttempts: 1,
                hooks: [
                    {
                        onResponse: ({ isResend }) => {
                            seen.push(isResend);

                            return "retry";
                        },
                    },
                ],
            },
        );

        await expect(api({ method: "POST" })).resolves.toBe("ok");
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(seen).toEqual([false, true]);
        expect(cancel).toHaveBeenCalledOnce();
    });

    it("gives the send a hook asks for its own timeout", async () => {
        const fetch = vi.fn(async () => {
            await new Promise((resolve) => setTimeout(resolve, 200));

            return ok();
        });
        const api = createFetchClient({
            timeout: 300,
            maximumAttempts: 1,
            hooks: [{ onResponse: () => "retry" }],
            fetch,
        });

        await expect(settle(api({}))).resolves.toBe("ok");
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("ignores the request to send a stream again", async () => {
        const { api, fetch } = client([ok], {
            hooks: [{ onResponse: () => "retry" }],
        });
        await api({ method: "POST", body: new ReadableStream() });

        expect(fetch).toHaveBeenCalledOnce();
    });

    it("lets a hook read a clone", async () => {
        const bodies: unknown[] = [];
        const { api } = client([ok], {
            hooks: [
                {
                    onResponse: async ({ response }) => {
                        bodies.push(await response.clone().json());
                    },
                },
            ],
        });

        await expect(api({})).resolves.toBe("ok");
        expect(bodies).toEqual(["ok"]);
    });

    it.each(["onRequest", "onResponse"] as const)(
        "does not retry what %s throws",
        async (name) => {
            const failure = networkError();
            const { api, fetch } = client([status(503)], {
                hooks: [
                    {
                        [name]: () => {
                            throw failure;
                        },
                    },
                ],
            });

            await expect(api({})).rejects.toBe(failure);
            expect(fetch.mock.calls.length).toBeLessThan(2);
        },
    );
});

describe("createFetchClient secrets in errors", () => {
    /** The message and cause of what a call rejects with. */
    async function reject(promise: Promise<unknown>): Promise<Error> {
        return promise.then(
            () => expect.unreachable(),
            (error: unknown) => error as Error,
        );
    }

    it("keeps the query and fragment of a refused pattern out", async () => {
        for (const path of ["/u/:id?token=SECRET", "/u/:id#SECRET"]) {
            for (const options of [{ base: "https://a.com/v1" }, {}]) {
                const api = createFetchClient({ ...options, fetch: vi.fn() });
                const error = await reject(
                    api({ path, pathParameters: { id: "1" } }),
                );
                expect(error).toBeInstanceOf(RangeError);
                expect(error.message).toContain("received /u/:id");
                expect(error.message).not.toContain("SECRET");
            }
        }
    });

    // The platform's own `fetch`, which quotes the URL it refuses.
    it("keeps the secrets of a URL that fetch refuses out", async () => {
        for (const path of [
            "/x?token=SECRET",
            "https://u:SECRET@h.com/x?t=SECRET",
            " https:u:SECRET@h.com/x",
        ]) {
            const error = await reject(createFetchClient()({ path }));
            expect(error).toBeInstanceOf(TypeError);
            expect(error.message).toMatch(/URL.*x/);
            expect(error.message).not.toContain("SECRET");
            expect(error.cause).toBeUndefined();
        }
    });

    it("keeps the query out of a URL that fetch quotes as parsed", async () => {
        const { api } = client([], {
            fetch: async (url) => {
                throw new TypeError(`cannot send ${new URL(url).href}`);
            },
        });
        const error = await reject(api({ query: { k: "SECRET" } }));

        expect(error.message).toBe("cannot send https://api.example.com/v1");
    });

    it("keeps the query out of an error that fetch throws at once", async () => {
        const { api } = client([], {
            fetch: (url) => {
                throw new TypeError(`cannot send ${url}`);
            },
        });
        const error = await reject(api({ query: { k: "SECRET" } }));

        expect(error.message).toBe("cannot send https://api.example.com/v1");
    });

    it("keeps the name and code of a fetch error it rewrites", async () => {
        const failure = Object.assign(
            new Error("request to https://a.com/x?k=SECRET failed"),
            { name: "FetchError", code: "ECONNRESET" },
        );
        const { api, fetch } = client([failure], {
            base: "https://a.com",
            baseDelay: 0,
        });
        const rejected = reject(
            api({ path: "/x", query: { k: "SECRET" }, maximumAttempts: 2 }),
        );
        await vi.runAllTimersAsync();
        const error = await rejected;

        expect(error).toMatchObject({
            name: "FetchError",
            code: "ECONNRESET",
            message: "request to https://a.com/x failed",
        });
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("keeps a header value the platform refuses out", async () => {
        const value = " Bearer SECRET\ndef ";
        for (const headers of [
            { authorization: value },
            [["authorization", value]] as const,
        ]) {
            for (const [options, request] of [
                [{ headers }, {}],
                [{}, { headers }],
            ]) {
                const { api } = client([], options);
                const error = await reject(api(request!));
                expect(error).toBeInstanceOf(TypeError);
                expect(error.message).toContain("[hidden]");
                expect(error.message).not.toContain("SECRET");
            }
        }
    });

    it("strips the credentials of a URL written in any form", async () => {
        for (const path of [
            "//u:SECRET@h.com/x",
            "https:u:SECRET@h.com/x",
            " https://u:SECRET@h.com/x",
            "HTTPS:\\\\u:SECRET@h.com/x",
        ]) {
            const api = createFetchClient({
                fetch: async () => new Response(null, { status: 404 }),
            });
            const error = await reject(api({ path }));
            expect(error.message).toContain("h.com/x: 404");
            expect(error.message).not.toContain("SECRET");
        }
    });

    it("leaves an @ of a path alone", async () => {
        const { api } = client([new Response(null, { status: 404 })]);
        const error = await reject(api({ path: "/users/a@b.com" }));

        expect(error.message).toContain("/v1/users/a@b.com: 404");
    });

    it("names JSON only for a JSON body and a JSON answer", async () => {
        const { api, sent } = client([new Response("a")]);
        await api({ method: "POST", body: "a", as: "text" });

        expect(sent[0]!.headers.has("content-type")).toBe(false);
        expect(sent[0]!.headers.has("accept")).toBe(false);
    });

    it("starts the backoff at baseDelay", async () => {
        const { api, fetch } = client([status(503), ok], {
            baseDelay: 10_000,
            maximumDelay: 10_000,
        });
        const result = api({});
        await vi.advanceTimersByTimeAsync(4000);
        expect(fetch).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(6000);

        expect(fetch).toHaveBeenCalledTimes(2);
        await expect(result).resolves.toBe("ok");
    });

    it("refuses another host of a scheme that has no origin", async () => {
        const { api, fetch } = client([ok], { base: "app://a/v1" });

        await expect(api({ path: "app://b/x" })).rejects.toThrow(RangeError);
        expect(fetch).not.toHaveBeenCalled();
    });
});

describe("createFetchClient types", () => {
    it("types a result by an `as` that is always given", () => {
        const { api } = client([Response.json({ a: 1 })]);
        const read = <As extends "text" | "bytes">(as: As) =>
            api({ path: "/x", as });

        expectTypeOf(() =>
            api({ path: "/x", as: "text" }),
        ).returns.toEqualTypeOf<Promise<string>>();
        expectTypeOf(read<"bytes">).returns.toEqualTypeOf<
            Promise<Uint8Array>
        >();
    });

    it("types a result as unknown when `as` may be left out", () => {
        const { api } = client([Response.json({ a: 1 })]);
        const get = (as?: "text") => api({ path: "/x", as });
        const spread = (flag: boolean) =>
            api({ path: "/x", ...(flag ? { as: "text" as const } : {}) });

        expectTypeOf(get).returns.toEqualTypeOf<Promise<unknown>>();
        expectTypeOf(spread).returns.toEqualTypeOf<Promise<unknown>>();
        expectTypeOf(() => api({})).returns.toEqualTypeOf<Promise<unknown>>();
    });
});
