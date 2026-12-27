import { describe, expect, it } from "vitest";
import type { ServerSentEventChannelType } from "./index.js";
import * as sseTopic from "./topics/sse.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return, resolve,
 * or say with a `RangeError` of its own which argument it cannot use.
 * Every argument is frozen, so a mutation fails too. A stream is read to its
 * end, and what a `create` function returns is used once.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const headers = { "content-type": "text/event-stream" };

/** One ordinary argument for each function, keyed by its name. */
const ordinaryArguments: Record<string, Record<string, unknown> | string> = {
    connectServerSentEvents: {
        url: "http://localhost",
        lastEventId: "1",
        baseDelay: 1,
        maximumDelay: 2,
        maximumAttempts: 1,
        idleTimeout: 1000,
        maximumEventSize: 100_000,
        isReconnectEnabled: false,
        fetch: async () => new Response("data: a\n\n", { headers }),
    },
    createServerSentEventChannel: { historySize: 2, maximumQueueSize: 2 },
    createServerSentEventParser: { maximumEventSize: 100_000 },
    createServerSentEventResponse: { events: [], heartbeatInterval: 5 },
    createServerSentEventWriter: {},
    formatServerSentEvent: { data: "a", event: "b", id: "c", retry: 1 },
    parseServerSentEvents: "data: a\n\n",
    readServerSentEvents: {
        source: ["data: a\n\n"],
        maximumEventSize: 100_000,
    },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "a\r\nb",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(sseTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

/** Calls one function and uses what it returns. */
async function use(name: string, argument: unknown): Promise<void> {
    const call = (
        sseTopic as unknown as Record<string, (value: unknown) => unknown>
    )[name]!;
    const result = call(argument) as Record<
        string,
        (...values: unknown[]) => unknown
    >;

    if (name === "createServerSentEventParser") {
        result.feed!("data: a\n\n");
        result.flush!();
    } else if (name === "createServerSentEventChannel") {
        const channel = result as unknown as ServerSentEventChannelType;
        const subscription = channel.subscribe();
        channel.publish({ data: "a" });
        channel.close();
        for await (const event of subscription) expect(event.data).toBe("a");
    } else if (name === "createServerSentEventWriter") {
        const { writable, readable } = result as unknown as TransformStream<
            unknown,
            Uint8Array
        >;
        const text = new Response(readable).text();
        const writer = writable.getWriter();
        await writer.write({ data: "a" });
        await writer.close();
        expect(await text).toContain("data: a\n");
    } else if (name === "createServerSentEventResponse") {
        await (result as unknown as Response).text();
    } else if (Symbol.asyncIterator in Object(result)) {
        for await (const event of result as unknown as AsyncIterable<unknown>) {
            expect(event).toBeDefined();
        }
    }
}

describe("input sweep", () => {
    it("has an ordinary argument for every function", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s answers ordinary and awkward input",
        async (name) => {
            const ordinary = ordinaryArguments[name]!;
            const variants: unknown[] = [ordinary];
            if (typeof ordinary === "string") variants.push(...awkwardTexts);
            else {
                for (const [field, value] of Object.entries(ordinary)) {
                    const awkward =
                        typeof value === "number"
                            ? awkwardNumbers
                            : typeof value === "string" && field !== "url"
                              ? awkwardTexts
                              : [];
                    for (const item of awkward) {
                        variants.push({ ...ordinary, [field]: item });
                    }
                }
            }

            for (const variant of variants) {
                if (typeof variant === "object") Object.freeze(variant);
                try {
                    await use(name, variant);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toContain(": ");
                }
            }
        },
    );
});
