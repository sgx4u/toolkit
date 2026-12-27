// A Node stream is one of the sources to handle; the function imports none.
/* eslint-disable no-restricted-imports */
import { Readable } from "node:stream";
import { describe, expect, it, vi } from "vitest";
import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { readServerSentEvents } from "./read-server-sent-events.js";
import type { ReadServerSentEventsArgumentsType } from "./read-server-sent-events.type.js";

const headers = { "content-type": "text/event-stream; charset=utf-8" };

/** A stream of the given pieces that tells when it is cancelled. */
function streamOf(
    pieces: string[],
    { isOpen = false, cancel = () => {} } = {},
): ReadableStream<Uint8Array> {
    return new ReadableStream({
        start(controller) {
            for (const piece of pieces) {
                controller.enqueue(new TextEncoder().encode(piece));
            }
            if (!isOpen) controller.close();
        },
        cancel,
    });
}

/** Reads the data of every event. */
async function readData(
    arguments_: ReadServerSentEventsArgumentsType,
): Promise<string[]> {
    const data: string[] = [];
    for await (const event of readServerSentEvents(arguments_)) {
        data.push(event.data);
    }
    return data;
}

describe("readServerSentEvents", () => {
    it("reads a whole text", async () => {
        expect(await readData({ source: "data: a\n\ndata: b\n\n" })).toEqual([
            "a",
            "b",
        ]);
    });

    it("reads a response, a stream and async iterables", async () => {
        const pieces = ["data: a\n", "\ndata: b\n\ndata: cut"];
        const expected = ["a", "b"];

        await expect(
            readData({
                source: new Response(streamOf(pieces), { headers }),
            }),
        ).resolves.toEqual(expected);
        await expect(readData({ source: streamOf(pieces) })).resolves.toEqual(
            expected,
        );
        await expect(readData({ source: pieces })).resolves.toEqual(expected);
        await expect(
            readData({
                source: (async function* () {
                    yield* pieces;
                })(),
            }),
        ).resolves.toEqual(expected);
    });

    it.each([
        ["no body", new Response(null, { headers })],
        ["status 204", new Response(null, { status: 204 })],
    ])("gives no events for %s", async (_name, source) => {
        await expect(readData({ source })).resolves.toEqual([]);
    });

    it("fails for a status that is not 2xx and leaves the body", async () => {
        const source = new Response('{"error":"no key"}', { status: 401 });
        const error = await readData({ source }).catch((reason) => reason);

        expect(error).toMatchObject({
            name: "ServerSentEventResponseError",
            message:
                "readServerSentEvents: response must have a 2xx status, received 401",
            status: 401,
        });
        await expect(error.response.json()).resolves.toEqual({
            error: "no key",
        });
    });

    it.each([
        ["application/json", "application/json"],
        [undefined, "none"],
    ])("fails for the content type %s", async (type, received) => {
        const source = new Response(streamOf(["data: a\n\n"]), {
            headers: type === undefined ? {} : { "content-type": type },
        });
        await expect(readData({ source })).rejects.toThrow(
            `readServerSentEvents: response must have content type text/event-stream, received ${received}`,
        );
    });

    it("cancels the stream when the loop is left early", async () => {
        const cancel = vi.fn();
        const source = streamOf(["data: a\n\ndata: b\n\n"], {
            isOpen: true,
            cancel,
        });
        for await (const event of readServerSentEvents({ source })) {
            expect(event.data).toBe("a");
            break;
        }
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it("stops with the reason on an abort while it waits", async () => {
        const cancel = vi.fn();
        const source = streamOf(["data: a\n\n"], { isOpen: true, cancel });
        const controller = new AbortController();
        const events = readServerSentEvents({
            source,
            signal: controller.signal,
        });
        await events.next();

        const pending = events.next();
        controller.abort(new Error("stop"));
        await expect(pending).rejects.toThrow("stop");
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it("cancels the stream when the signal had already aborted", async () => {
        const cancel = vi.fn();
        const source = streamOf(["data: a\n\n"], { isOpen: true, cancel });
        await expect(
            readData({ source, signal: AbortSignal.abort() }),
        ).rejects.toMatchObject({ name: "AbortError" });
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it("gives the events before the one that is too long", async () => {
        const data: ServerSentEventType[] = [];
        const read = async () => {
            for await (const event of readServerSentEvents({
                source: [`data: a\n\n${"x".repeat(50)}`],
                maximumEventSize: 20,
            })) {
                data.push(event);
            }
        };
        await expect(read()).rejects.toThrow(
            /^readServerSentEvents: an event must be at most 20 characters/,
        );
        expect(data).toHaveLength(1);
    });

    it("passes on the error of the source", async () => {
        const source = new ReadableStream<Uint8Array>({
            pull(controller) {
                controller.error(new Error("broken"));
            },
        });
        await expect(readData({ source })).rejects.toThrow("broken");
    });

    it.each([
        ["while it waits", false],
        ["that had aborted", true],
    ])(
        "destroys a Node stream on an abort %s",
        async (_name, isAbortedFirst) => {
            const source = new Readable({ read: () => {} });
            const controller = new AbortController();
            if (isAbortedFirst) controller.abort();
            const events = readServerSentEvents({
                source,
                signal: controller.signal,
            });
            const step = events.next();
            controller.abort();

            await expect(step).rejects.toMatchObject({ name: "AbortError" });
            expect(source.destroyed).toBe(true);
        },
    );
});
