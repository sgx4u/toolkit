// A Node stream is one of the sources to handle; the function imports none.
/* eslint-disable no-restricted-imports */
import { Readable } from "node:stream";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SERVER_SENT_EVENT_HEADERS } from "../constants/server-sent-event-headers.constant.js";
import { createServerSentEventChannel } from "../create-server-sent-event-channel/create-server-sent-event-channel.js";
import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";
import { createServerSentEventResponse } from "./create-server-sent-event-response.js";

const decoder = new TextDecoder();

/** Reads the next piece of a body as text. */
async function readText(
    reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<string | undefined> {
    const { done, value } = await reader.read();
    return done ? undefined : decoder.decode(value);
}

/** A stream that stays open and tells when it is cancelled. */
function openStream(cancel: () => void) {
    return new ReadableStream<ServerSentEventInputType>({ cancel });
}

afterEach(() => {
    vi.useRealTimers();
});

describe("createServerSentEventResponse", () => {
    it("streams the events with the headers of an event stream", async () => {
        const response = createServerSentEventResponse({
            events: [{ data: "1" }, { data: "2", id: "b" }],
        });

        expect(response.status).toBe(200);
        expect(Object.fromEntries(response.headers)).toEqual(
            SERVER_SENT_EVENT_HEADERS,
        );
        expect(Object.isFrozen(SERVER_SENT_EVENT_HEADERS)).toBe(true);
        await expect(response.text()).resolves.toBe(
            "data: 1\n\nid: b\ndata: 2\n\n",
        );
    });

    it("adds and replaces headers", () => {
        const response = createServerSentEventResponse({
            events: [],
            headers: [
                ["cache-control", "no-store"],
                ["set-cookie", "a=1"],
                ["set-cookie", "b=2"],
            ],
        });
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    });

    it("sends a comment after each quiet interval", async () => {
        vi.useFakeTimers();
        const channel = createServerSentEventChannel();
        const reader = createServerSentEventResponse({
            events: channel.subscribe(),
        }).body!.getReader();

        const first = readText(reader);
        await vi.advanceTimersByTimeAsync(15_000);
        await expect(first).resolves.toBe(": keep-alive\n\n");

        const second = readText(reader);
        await vi.advanceTimersByTimeAsync(10_000);
        channel.publish({ data: "a", id: "1" });
        await expect(second).resolves.toBe("id: 1\ndata: a\n\n");

        // The interval starts again after an event.
        const third = readText(reader);
        await vi.advanceTimersByTimeAsync(14_999);
        channel.publish({ data: "b", id: "2" });
        await expect(third).resolves.toBe("id: 2\ndata: b\n\n");

        channel.close();
        await expect(readText(reader)).resolves.toBeUndefined();
        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps no pile of comments for a client that does not read", async () => {
        vi.useFakeTimers();
        const reader = createServerSentEventResponse({
            events: openStream(() => {}),
            heartbeatInterval: 10,
        }).body!.getReader();
        await vi.advanceTimersByTimeAsync(1000);

        await expect(readText(reader)).resolves.toBe(": keep-alive\n\n");
        const next = readText(reader);
        let isRead = false;
        void next.then(() => (isRead = true));
        await vi.advanceTimersByTimeAsync(0);
        expect(isRead).toBe(false);
        await reader.cancel();
    });

    it("sends no comment with Infinity", async () => {
        vi.useFakeTimers();
        const response = createServerSentEventResponse({
            events: openStream(() => {}),
            heartbeatInterval: Infinity,
        });
        expect(vi.getTimerCount()).toBe(0);
        await response.body!.cancel();
    });

    it("closes the events when the client goes away", async () => {
        vi.useFakeTimers();
        const cancel = vi.fn();
        const response = createServerSentEventResponse({
            events: openStream(cancel),
        });
        await response.body!.cancel();
        await vi.advanceTimersByTimeAsync(0);

        expect(cancel).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("closes an async generator after its wait", async () => {
        let isClosed = false;
        const events = (async function* () {
            try {
                while (true) yield { data: "a" };
            } finally {
                isClosed = true;
            }
        })();
        const reader = createServerSentEventResponse({
            events,
        }).body!.getReader();
        await readText(reader);
        await reader.cancel();

        await vi.waitFor(() => expect(isClosed).toBe(true));
    });

    it("ends and closes the events on an abort", async () => {
        const cancel = vi.fn();
        const controller = new AbortController();
        const response = createServerSentEventResponse({
            events: openStream(cancel),
            signal: controller.signal,
        });
        const text = response.text();
        controller.abort();

        await expect(text).resolves.toBe("");
        await vi.waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    });

    it("is empty for a signal that had already aborted", async () => {
        vi.useFakeTimers();
        const cancel = vi.fn();
        const response = createServerSentEventResponse({
            events: openStream(cancel),
            signal: AbortSignal.abort(),
        });
        await vi.advanceTimersByTimeAsync(0);

        expect(cancel).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
        vi.useRealTimers();
        await expect(response.text()).resolves.toBe("");
    });

    it("fails the body for an error of the events", async () => {
        const events = (async function* () {
            yield { data: "a" };
            throw new Error("source broke");
        })();
        await expect(
            createServerSentEventResponse({ events }).text(),
        ).rejects.toThrow("source broke");
    });

    it("fails the body and closes the events for a bad event", async () => {
        let isClosed = false;
        const events = (function* () {
            try {
                yield { event: "a\nb" };
                yield { data: "never" };
            } finally {
                isClosed = true;
            }
        })();
        await expect(
            createServerSentEventResponse({ events }).text(),
        ).rejects.toThrow(RangeError);
        await vi.waitFor(() => expect(isClosed).toBe(true));
    });

    it.each([0, -1, Number.NaN])(
        "refuses a heartbeatInterval of %s",
        (heartbeatInterval) => {
            expect(() =>
                createServerSentEventResponse({
                    events: [],
                    heartbeatInterval,
                }),
            ).toThrow(
                `createServerSentEventResponse: heartbeatInterval must be a number above 0, received ${heartbeatInterval}`,
            );
        },
    );

    it.each([
        [
            "an error of the source",
            new ReadableStream<ServerSentEventInputType>({
                start: (controller) => controller.error(new Error("lost")),
            }),
            "lost",
        ],
        ["an event that cannot be written", [{ event: "a\nb" }], "event"],
    ])("tells onError about %s", async (_name, events, message) => {
        const onError = vi.fn();
        const response = createServerSentEventResponse({ events, onError });

        await expect(response.text()).rejects.toThrow(message);
        expect(onError).toHaveBeenCalledOnce();
        expect(onError.mock.calls[0]![0].message).toContain(message);
    });

    it("does not call onError when the client goes away", async () => {
        const onError = vi.fn();
        const response = createServerSentEventResponse({
            events: openStream(() => {}),
            onError,
        });
        await response.body!.cancel();
        expect(onError).not.toHaveBeenCalled();
    });

    it("does not call onError for a source that fails after that", async () => {
        const onError = vi.fn();
        let fail = (_error: Error): void => undefined;
        const events: AsyncIterable<ServerSentEventInputType> = {
            [Symbol.asyncIterator]: () => ({
                next: () =>
                    new Promise((_resolve, reject) => {
                        fail = reject;
                    }),
            }),
        };
        const response = createServerSentEventResponse({ events, onError });
        await response.body!.cancel();
        fail(new Error("late"));
        await new Promise((resolve) => setTimeout(resolve));

        expect(onError).not.toHaveBeenCalled();
    });

    it("destroys a Node stream of events when the client goes away", async () => {
        const events = new Readable({ objectMode: true, read: () => {} });
        const response = createServerSentEventResponse({ events });
        await response.body!.cancel();

        expect(events.destroyed).toBe(true);
    });
});
