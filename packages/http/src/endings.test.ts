// eslint-disable-next-line no-restricted-imports -- the listeners of a signal
import { getEventListeners } from "node:events";
// eslint-disable-next-line no-restricted-imports -- these tests need a real server
import { createServer, get, request } from "node:http";
// eslint-disable-next-line no-restricted-imports -- these tests need a real server
import type { ClientRequest, IncomingMessage, ServerResponse } from "node:http";
// eslint-disable-next-line no-restricted-imports -- these tests need a real server
import type { AddressInfo } from "node:net";
// eslint-disable-next-line no-restricted-imports -- a Node stream as a source
import { Readable } from "node:stream";
// eslint-disable-next-line no-restricted-imports -- waits for a drained request
import { finished } from "node:stream/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MultipartError, readMultipart } from "./index.js";
import type { ReadMultipartArgumentsType } from "./index.js";

/**
 * Every way a reading can end, with every kind of source. Each must settle at
 * once, close the source and leave nothing behind.
 */

const contentType = "multipart/form-data; boundary=b";
const full = new TextEncoder().encode(
    '--b\r\nContent-Disposition: form-data; name="f"; filename="a"\r\n\r\n' +
        '0123456789\r\n--b\r\nContent-Disposition: form-data; name="t"\r\n\r\n' +
        "after\r\n--b--\r\n",
);
/** Up to the middle of the file. */
const cut = full.subarray(0, full.indexOf(0x35));
/** Up to the middle of the first headers. */
const headers = full.subarray(0, 20);

/** A source that is given its bytes by the test. */
type FixtureType = {
    send: (bytes: Uint8Array) => void;
    end: () => void;
    /** The arguments, asked for after the first `send`. */
    open: () => ReadMultipartArgumentsType;
    /** Fails unless the source was closed, or has ended. */
    closed: (hasEnded: boolean) => Promise<void>;
};

type EndingType = {
    name: string;
    /** Whether it needs a read that waits for the source. */
    isPending?: boolean;
    hasEnded?: boolean;
    run: (fixture: FixtureType, signal: AbortController) => Promise<void>;
};

/** A promise that fails the test when it does not settle at once. */
async function atOnce<Value>(promise: Promise<Value>): Promise<Value> {
    let timer: ReturnType<typeof setTimeout>;
    const late = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error("did not settle")), 1000);
    });
    try {
        return await Promise.race([promise, late]);
    } finally {
        clearTimeout(timer!);
    }
}

/** The reading of a fixture with a signal and maybe a file limit. */
function read(
    fixture: FixtureType,
    { signal }: AbortController,
    maximumFileSize?: number,
) {
    return readMultipart({
        ...fixture.open(),
        signal,
        ...(maximumFileSize === undefined ? {} : { maximumFileSize }),
    } as ReadMultipartArgumentsType);
}

/** Reads every part and file. */
async function drain(reading: ReturnType<typeof read>): Promise<void> {
    for await (const part of reading) {
        if (part.type === "file") await new Response(part.stream).text();
    }
}

/** The stream of the file that is the first part. */
async function fileOf(reading: ReturnType<typeof read>) {
    const { value } = await reading.next();
    if (value?.type !== "file") throw new Error("not a file");

    return value.stream;
}

const stop = new Error("stop");

/** Aborts a little later, while a read waits. */
function abortSoon(controller: AbortController): void {
    setTimeout(() => controller.abort(stop), 5);
}

const endings: EndingType[] = [
    {
        name: "a complete read",
        hasEnded: true,
        async run(fixture, controller) {
            fixture.send(full);
            fixture.end();
            await atOnce(drain(read(fixture, controller)));
        },
    },
    {
        name: "an early return",
        async run(fixture, controller) {
            fixture.send(full);
            const reading = read(fixture, controller);
            const stream = await fileOf(reading);
            await atOnce(reading.return());
            await expect(new Response(stream).text()).rejects.toThrow(
                RangeError,
            );
        },
    },
    {
        name: "a break",
        async run(fixture, controller) {
            fixture.send(full);
            await atOnce(
                (async () => {
                    for await (const _part of read(fixture, controller)) break;
                })(),
            );
        },
    },
    {
        name: "an error in the loop of the caller",
        async run(fixture, controller) {
            fixture.send(full);
            const failure = new Error("disk full");
            await expect(
                atOnce(
                    (async () => {
                        for await (const _part of read(fixture, controller)) {
                            throw failure;
                        }
                    })(),
                ),
            ).rejects.toBe(failure);
        },
    },
    {
        name: "a limit error",
        async run(fixture, controller) {
            fixture.send(full);
            await expect(
                atOnce(drain(read(fixture, controller, 1))),
            ).rejects.toSatisfy(MultipartError.is);
        },
    },
    {
        name: "a broken body",
        hasEnded: true,
        async run(fixture, controller) {
            fixture.send(cut);
            fixture.end();
            await expect(
                atOnce(drain(read(fixture, controller))),
            ).rejects.toSatisfy(MultipartError.is);
        },
    },
    {
        name: "an abort before the first read",
        async run(fixture, controller) {
            fixture.send(full);
            controller.abort(stop);
            await expect(atOnce(read(fixture, controller).next())).rejects.toBe(
                stop,
            );
        },
    },
    {
        name: "an abort in the same tick as the first read",
        isPending: true,
        async run(fixture, controller) {
            fixture.send(headers);
            const next = read(fixture, controller).next();
            controller.abort(stop);
            await expect(atOnce(next)).rejects.toBe(stop);
        },
    },
    {
        name: "an abort during a pending read of headers",
        isPending: true,
        async run(fixture, controller) {
            fixture.send(headers);
            const next = read(fixture, controller).next();
            abortSoon(controller);
            await expect(atOnce(next)).rejects.toBe(stop);
        },
    },
    {
        name: "an abort during a pending read of a file",
        isPending: true,
        async run(fixture, controller) {
            fixture.send(cut);
            const reading = read(fixture, controller);
            const text = new Response(await fileOf(reading)).text();
            abortSoon(controller);
            await expect(atOnce(text)).rejects.toBe(stop);
            await expect(atOnce(reading.next())).rejects.toBe(stop);
        },
    },
    {
        name: "an abort after a read",
        async run(fixture, controller) {
            fixture.send(full);
            const reading = read(fixture, controller);
            const stream = await fileOf(reading);
            controller.abort(stop);
            await expect(new Response(stream).text()).rejects.toBe(stop);
            await expect(atOnce(reading.next())).rejects.toBe(stop);
        },
    },
    {
        name: "an abort after a read that was pending",
        isPending: true,
        async run(fixture, controller) {
            fixture.send(headers);
            const reading = read(fixture, controller);
            setTimeout(() => fixture.send(cut.subarray(headers.length)), 5);
            await atOnce(fileOf(reading));
            controller.abort(stop);
            await expect(atOnce(reading.next())).rejects.toBe(stop);
        },
    },
    {
        name: "a return during a pending read of a file",
        isPending: true,
        async run(fixture, controller) {
            fixture.send(cut);
            const reading = read(fixture, controller);
            const text = new Response(await fileOf(reading)).text();
            const result = expect(atOnce(text)).rejects.toThrow(RangeError);
            await new Promise((resolve) => setTimeout(resolve, 5));
            await atOnce(reading.return());
            await result;
        },
    },
];

/** Chunks given one by one, and taken as they come. */
function createFeed() {
    const chunks: (Uint8Array | undefined)[] = [];
    let wake = (): void => undefined;

    return {
        send(bytes: Uint8Array): void {
            chunks.push(bytes.slice());
            wake();
        },
        end(): void {
            chunks.push(undefined);
            wake();
        },
        /** The next chunk, or `undefined` at the end. */
        async take(): Promise<Uint8Array | undefined> {
            while (chunks.length === 0) {
                await new Promise<void>((resolve) => (wake = resolve));
            }

            return chunks.shift();
        },
    };
}

/** A web stream of a feed, which tells whether it was cancelled. */
function createStream() {
    const feed = createFeed();
    const state = { isCancelled: false };
    const stream = new ReadableStream<Uint8Array>(
        {
            async pull(controller) {
                const chunk = await feed.take();
                if (state.isCancelled) return;
                if (chunk) controller.enqueue(chunk);
                else controller.close();
            },
            cancel() {
                state.isCancelled = true;
            },
        },
        { highWaterMark: 0 },
    );

    return { feed, state, stream };
}

/** A `Request` with a streamed body. */
function createRequest(body: ReadableStream<Uint8Array>): Request {
    return new Request("http://localhost/", {
        method: "POST",
        headers: { "content-type": contentType },
        body,
        duplex: "half",
    } as RequestInit);
}

/**
 * The other branch of a teed stream is cancelled only now, which settles only
 * when the first branch was cancelled too.
 */
async function closedBranch(
    other: ReadableStream<Uint8Array>,
    state: { isCancelled: boolean },
    hasEnded: boolean,
): Promise<void> {
    if (!hasEnded) expect(state.isCancelled).toBe(false);
    await atOnce(other.cancel());
    expect(state.isCancelled).toBe(!hasEnded);
}

type SourceType = {
    name: string;
    isWhole?: boolean;
    create: () => Promise<FixtureType>;
};

const sources: SourceType[] = [
    {
        name: "a Request",
        async create() {
            const { feed, state, stream } = createStream();
            const source = createRequest(stream);

            return {
                ...feed,
                open: () => ({ source }),
                async closed(hasEnded) {
                    await vi.waitFor(() =>
                        expect(state.isCancelled).toBe(!hasEnded),
                    );
                },
            };
        },
    },
    {
        name: "a cloned Request",
        async create() {
            const { feed, state, stream } = createStream();
            const source = createRequest(stream);
            const copy = source.clone();

            return {
                ...feed,
                open: () => ({ source }),
                closed: (hasEnded) => closedBranch(copy.body!, state, hasEnded),
            };
        },
    },
    {
        name: "a teed stream",
        async create() {
            const { feed, state, stream } = createStream();
            const [source, other] = stream.tee();

            return {
                ...feed,
                open: () => ({ source, contentType }),
                closed: (hasEnded) => closedBranch(other, state, hasEnded),
            };
        },
    },
    {
        name: "a web stream",
        async create() {
            const { feed, state, stream } = createStream();

            return {
                ...feed,
                open: () => ({ source: stream, contentType }),
                async closed(hasEnded) {
                    await vi.waitFor(() =>
                        expect(state.isCancelled).toBe(!hasEnded),
                    );
                },
            };
        },
    },
    {
        name: "an async iterable",
        async create() {
            const feed = createFeed();
            let isReturned = false;
            async function* chunks() {
                for (;;) {
                    const chunk = await feed.take();
                    if (!chunk) return;
                    yield chunk;
                }
            }
            const source: AsyncIterable<Uint8Array> = {
                [Symbol.asyncIterator]() {
                    const iterator = chunks();

                    return {
                        next: () => iterator.next(),
                        return: () => {
                            isReturned = true;

                            return iterator.return();
                        },
                    };
                },
            };

            return {
                ...feed,
                open: () => ({ source, contentType }),
                async closed(hasEnded) {
                    await vi.waitFor(() => expect(isReturned).toBe(!hasEnded));
                    // Lets a read that still waits for the feed finish.
                    feed.end();
                },
            };
        },
    },
    {
        name: "a Node stream",
        async create() {
            const source = new Readable({ read: () => undefined });

            return {
                send: (bytes) => void source.push(bytes),
                end: () => void source.push(null),
                open: () => ({ source, contentType }),
                async closed() {
                    await vi.waitFor(() => expect(source.destroyed).toBe(true));
                },
            };
        },
    },
    {
        name: "bytes",
        isWhole: true,
        async create() {
            const chunks: number[] = [];

            return {
                send: (bytes) => void chunks.push(...bytes),
                end: () => undefined,
                open: () => ({ source: Uint8Array.from(chunks), contentType }),
                closed: async () => undefined,
            };
        },
    },
    {
        name: "a Node server request",
        async create() {
            const client = request(url, {
                method: "POST",
                headers: { "content-type": contentType },
            });
            client.on("error", () => undefined);
            const [incoming, response] = await exchange(client);

            return {
                send: (bytes) => void client.write(bytes),
                end: () => void client.end(),
                open: () => ({ source: incoming }),
                async closed(hasEnded) {
                    // It is left unread, so that it can still be answered.
                    if (!hasEnded) expect(incoming.destroyed).toBe(false);
                    const answer = new Promise<number | undefined>(
                        (resolve) => {
                            client.on("response", (message) => {
                                message.resume();
                                message.on("end", () =>
                                    resolve(message.statusCode),
                                );
                            });
                        },
                    );
                    response.writeHead(413, { connection: "close" }).end();
                    await expect(atOnce(answer)).resolves.toBe(413);
                    client.destroy();
                    await noConnections();
                },
            };
        },
    },
    {
        name: "a Node client response",
        async create() {
            const client = get(url, { agent: false });
            const answered = new Promise<IncomingMessage>((resolve) =>
                client.on("response", resolve),
            );
            const [, response] = await exchange();
            response.writeHead(200, { "content-type": contentType });
            response.flushHeaders();
            const source = await answered;

            return {
                send: (bytes) => void response.write(bytes),
                end: () => void response.end(),
                open: () => ({ source }),
                async closed() {
                    await vi.waitFor(() => expect(source.destroyed).toBe(true));
                    await noConnections();
                },
            };
        },
    },
];

/** Gives the next request the server receives to its caller. */
let receive: (both: [IncomingMessage, ServerResponse]) => void;
let url = "";

const server = createServer((incoming, response) =>
    receive([incoming, response]),
);

/** The next request of the server, with its response. */
function exchange(
    client?: ClientRequest,
): Promise<[IncomingMessage, ServerResponse]> {
    const received = new Promise<[IncomingMessage, ServerResponse]>(
        (resolve) => (receive = resolve),
    );
    client?.flushHeaders();

    return received;
}

/** Waits until no socket is open on the server. */
async function noConnections(): Promise<void> {
    await vi.waitFor(async () => {
        const count = await new Promise<number>((resolve) =>
            server.getConnections((_error, total) => resolve(total)),
        );
        expect(count).toBe(0);
    });
}

beforeAll(async () => {
    await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", resolve),
    );
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
    server.closeAllConnections();
    server.close();
});

describe.each(sources)("$name as the source", ({ isWhole, create }) => {
    // A source that is whole from the start has no read that waits.
    const cases = endings.filter(({ isPending }) => !(isWhole && isPending));

    it.each(cases)(
        "settles and closes on $name",
        async ({ run, hasEnded = false }) => {
            const fixture = await create();
            const controller = new AbortController();

            await run(fixture, controller);
            await fixture.closed(hasEnded);

            expect(getEventListeners(controller.signal, "abort")).toEqual([]);
        },
    );
});

describe("an abort in the same tick as a read", () => {
    it("leaves a server request to be drained", async () => {
        const client = request(url, {
            method: "POST",
            headers: { "content-type": contentType },
        });
        const [incoming, response] = await exchange(client);
        client.write(headers);
        const controller = new AbortController();

        const next = readMultipart({
            source: incoming,
            signal: controller.signal,
        }).next();
        controller.abort(stop);

        await expect(atOnce(next)).rejects.toBe(stop);
        expect(incoming.listenerCount("data")).toBe(0);
        incoming.resume();
        client.end(full.subarray(headers.length));
        await atOnce(finished(incoming));
        client.on("response", (message) => message.resume());
        response.writeHead(413, { connection: "close" }).end();
        await noConnections();
    });
});

describe("a declared length above the total", () => {
    it("closes a Node client response that was not read", async () => {
        const client = get(url, { agent: false });
        const answered = new Promise<IncomingMessage>((resolve) =>
            client.on("response", resolve),
        );
        const [, response] = await exchange();
        response.writeHead(200, {
            "content-type": contentType,
            "content-length": "5000000",
        });
        response.flushHeaders();
        const source = await answered;

        await expect(
            atOnce(readMultipart({ source, maximumTotalSize: 100 }).next()),
        ).rejects.toSatisfy(MultipartError.is);
        expect(source.destroyed).toBe(true);
        await noConnections();
    });

    it("cancels a cloned Request that was not read", async () => {
        const source = createRequest(createStream().stream);
        const copy = source.clone();
        source.headers.set("content-length", "5000000");

        await expect(
            atOnce(readMultipart({ source, maximumTotalSize: 100 }).next()),
        ).rejects.toSatisfy(MultipartError.is);
        await atOnce(copy.body!.cancel());
    });

    it("leaves a server request unread when it is a body", async () => {
        const client = request(url, { method: "POST" });
        client.on("error", () => undefined);
        const [incoming] = await exchange(client);
        const headers = { "content-type": contentType };
        const source = { headers, body: incoming };
        client.write(full);

        await expect(
            atOnce(
                readMultipart({
                    source,
                    maximumTotalSize: 10,
                }).next(),
            ),
        ).rejects.toSatisfy(MultipartError.is);
        expect(incoming.destroyed).toBe(false);
        client.destroy();
        await noConnections();
    });
});
