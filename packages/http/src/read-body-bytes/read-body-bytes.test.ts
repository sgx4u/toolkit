import { describe, expect, it, vi } from "vitest";
import { readBodyBytes } from "../index.js";
import type { BodyProgressType } from "../index.js";

/** A response whose body arrives in the given chunks. */
function chunked(
    chunks: string[],
    headers: Record<string, string> = {},
    onCancel = vi.fn(),
): Response {
    const pending = [...chunks];
    const body = new ReadableStream<Uint8Array>({
        pull(controller) {
            const next = pending.shift();
            if (next === undefined) controller.close();
            else controller.enqueue(new TextEncoder().encode(next));
        },
        cancel: onCancel,
    });

    return new Response(body, { headers });
}

async function progressOf(body: Response): Promise<BodyProgressType[]> {
    const events: BodyProgressType[] = [];
    await readBodyBytes({ body, onProgress: (event) => events.push(event) });

    return events;
}

describe("readBodyBytes", () => {
    it("reads a response and a request body", async () => {
        await expect(
            readBodyBytes({ body: new Response("abc") }),
        ).resolves.toEqual(new Uint8Array([97, 98, 99]));
        await expect(
            readBodyBytes({
                body: new Request("https://a.com", {
                    method: "POST",
                    body: "hi",
                }),
            }),
        ).resolves.toEqual(new Uint8Array([104, 105]));
        await expect(
            readBodyBytes({ body: chunked(["ab", "", "c"]) }),
        ).resolves.toEqual(new Uint8Array([97, 98, 99]));
    });

    it("gives empty bytes and no progress for no body", async () => {
        const onProgress = vi.fn();

        await expect(
            readBodyBytes({
                body: new Response(null, { status: 204 }),
                onProgress,
            }),
        ).resolves.toEqual(new Uint8Array(0));
        expect(onProgress).not.toHaveBeenCalled();
    });

    it("accepts a body of the maximum size and refuses a larger one", async () => {
        await expect(
            readBodyBytes({ body: new Response("abc"), maximumSize: 3 }),
        ).resolves.toHaveLength(3);

        const onCancel = vi.fn();
        const error: unknown = await readBodyBytes({
            body: chunked(["ab", "cd", "ef"], {}, onCancel),
            maximumSize: 3,
        }).catch((reason: unknown) => reason);

        expect(error).toMatchObject({
            name: "ResponseBodyError",
            details: { reason: "too-large", maximumSize: 3 },
        });
        expect(onCancel).toHaveBeenCalledOnce();
    });

    it("reports the declared total while it can be right", async () => {
        await expect(
            progressOf(chunked(["ab", "c"], { "content-length": "3" })),
        ).resolves.toEqual([
            { loaded: 2, total: 3 },
            { loaded: 3, total: 3 },
        ]);
        for (const headers of <Record<string, string>[]>[
            {},
            { "content-length": "3x" },
            { "content-length": "3", "content-encoding": "gzip" },
        ]) {
            await expect(
                progressOf(chunked(["abc"], headers)),
            ).resolves.toEqual([{ loaded: 3, total: undefined }]);
        }
        await expect(
            progressOf(chunked(["ab", "cd"], { "content-length": "3" })),
        ).resolves.toEqual([
            { loaded: 2, total: 3 },
            { loaded: 4, total: undefined },
        ]);
    });

    it("cancels the stream when onProgress throws", async () => {
        const onCancel = vi.fn();

        await expect(
            readBodyBytes({
                body: chunked(["a", "b"], {}, onCancel),
                onProgress: () => {
                    throw new Error("stop");
                },
            }),
        ).rejects.toThrow("stop");
        expect(onCancel).toHaveBeenCalledOnce();
    });

    it("rejects with the reason of the signal and cancels", async () => {
        const controller = new AbortController();
        const removed = vi.spyOn(controller.signal, "removeEventListener");
        const onCancel = vi.fn();
        const stalled = new Response(new ReadableStream({ cancel: onCancel }));
        const reading = readBodyBytes({
            body: stalled,
            signal: controller.signal,
        });
        controller.abort(new Error("enough"));

        await expect(reading).rejects.toThrow("enough");
        expect(onCancel).toHaveBeenCalledOnce();
        expect(removed).toHaveBeenCalled();

        const unread = vi.fn();
        await expect(
            readBodyBytes({
                body: chunked(["a"], {}, unread),
                signal: controller.signal,
            }),
        ).rejects.toThrow("enough");
        expect(unread).toHaveBeenCalledOnce();
        await expect(
            readBodyBytes({
                body: new Response(null),
                signal: controller.signal,
            }),
        ).rejects.toThrow("enough");
    });

    it("prefers the reason over the error of a stream it stopped", async () => {
        const controller = new AbortController();
        const body = new Response(
            new ReadableStream({
                start: (stream) =>
                    controller.signal.addEventListener("abort", () =>
                        stream.error(new Error("socket closed")),
                    ),
            }),
        );
        const reading = readBodyBytes({ body, signal: controller.signal });
        controller.abort(new Error("enough"));

        await expect(reading).rejects.toThrow("enough");
    });

    it("passes on the error of a broken stream", async () => {
        const body = new Response(
            new ReadableStream({
                pull: (controller) => controller.error(new Error("broken")),
            }),
        );

        await expect(readBodyBytes({ body })).rejects.toThrow("broken");
    });

    it("refuses a request the platform cannot stream", async () => {
        const body = new Request("https://a.com", {
            method: "POST",
            body: "hi",
        });
        // Some browsers have no `Request.body`.
        Object.defineProperty(body, "body", { value: undefined });

        await expect(readBodyBytes({ body })).rejects.toThrow(
            "readBodyBytes: body must have a stream, received one without (a request in a browser that has no Request.body)",
        );
    });

    it("refuses a text chunk at once, which has no size in bytes", async () => {
        const onCancel = vi.fn();
        // A Node stream with an encoding gives such chunks.
        const body = new Response(
            new ReadableStream({
                start: (controller) =>
                    controller.enqueue("abc" as unknown as Uint8Array),
                cancel: onCancel,
            }),
        );

        await expect(readBodyBytes({ body, maximumSize: 1 })).rejects.toThrow(
            new RangeError(
                "readBodyBytes: body must give Uint8Array chunks, received a string",
            ),
        );
        expect(onCancel).toHaveBeenCalledOnce();
    });

    it("refuses a used or locked body and a bad size", async () => {
        const used = new Response("abc");
        await used.text();
        const locked = new Response("abc");
        locked.body!.getReader();

        await expect(readBodyBytes({ body: used })).rejects.toThrow(
            "readBodyBytes: body must be unread and unlocked, received a used one",
        );
        await expect(readBodyBytes({ body: locked })).rejects.toThrow(
            "received a locked one",
        );
        for (const maximumSize of [-1, Number.NaN]) {
            await expect(
                readBodyBytes({ body: new Response("a"), maximumSize }),
            ).rejects.toThrow(RangeError);
        }
    });
});
