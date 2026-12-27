import { describe, expect, it } from "vitest";
import { createFetchClient, readBodyBytes } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at these sizes, so the limit tells that
 * apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

async function expectInTime(run: () => Promise<unknown>): Promise<void> {
    const started = performance.now();
    await run().catch(() => undefined);
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}

/** A response that answers with the text and the headers. */
function client(
    text: string,
    status = 200,
    headers: Record<string, string> = {},
) {
    return createFetchClient({
        base: "https://a.com",
        maximumAttempts: 1,
        fetch: async () => new Response(text, { status, headers }),
    });
}

describe("hostile input", () => {
    it.each(["a", "/", "\\", "?", "#", "@", ":", "a:", "a://", "%", "\t", " "])(
        "builds a URL from a long path of %j",
        async (piece) => {
            const path = piece.repeat(hostileLength / piece.length);
            const api = client("1", 404);

            await expectInTime(() => api({ path }));
            await expectInTime(() => api({ path: `https://a.com/${path}` }));
            await expectInTime(() => api({ path: `https:${path}` }));
        },
    );

    it.each(["[", "{", '"', "<", "a ", "__proto__"])(
        "reads or refuses a long body of %j",
        async (piece) => {
            const text = piece.repeat(hostileLength);

            await expectInTime(() => client(text)({}));
            await expectInTime(() => client(text, 500)({}));
        },
    );

    it("reads a long error header", async () => {
        const headers = {
            "retry-after": "9".repeat(10_000),
            ratelimit: "a=0;".repeat(10_000),
        };

        await expectInTime(() => client("", 429, headers)({}));
        await expectInTime(() => client("", 503, headers)({}));
    });

    it("joins many small chunks in time", async () => {
        const chunk = new Uint8Array(1);
        let left = 50_000;
        const body = new Response(
            new ReadableStream({
                pull(controller) {
                    if (left-- === 0) controller.close();
                    else controller.enqueue(chunk);
                },
            }),
        );

        await expectInTime(() => readBodyBytes({ body }));
    });
});
