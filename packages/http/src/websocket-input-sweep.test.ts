import { describe, expect, it } from "vitest";
import * as websocketTopic from "./topics/websocket.topic.js";
import type { WebSocketLikeType } from "./index.js";

/**
 * The input sweep: every export is called with ordinary arguments and with the
 * awkward values its types allow. A call may only return, or throw a
 * `RangeError` for an argument that is out of range. Every argument is frozen,
 * so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** A socket that never does anything. */
const createSocket = (): WebSocketLikeType => ({
    readyState: 0,
    protocol: "",
    binaryType: "blob",
    send: () => {},
    close: () => {},
    addEventListener: () => {},
});

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, object> = {
    createWebSocketClient: { url: "ws://test", createSocket },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "\r\n",
];

const awkwardNumbers = [0, -0, -1, 0.5, 1, Number.NaN, Infinity, 1e300];

const numberNames = [
    "maximumQueueSize",
    "heartbeatInterval",
    "heartbeatTimeout",
    "connectTimeout",
    "baseDelay",
    "maximumDelay",
    "maximumAttempts",
];

describe("input sweep", () => {
    it("has one ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(
            Object.keys(websocketTopic).sort(),
        );
    });

    it("createWebSocketClient takes it, or says which argument is wrong", () => {
        const base = ordinaryArguments["createWebSocketClient"]!;
        const variants = [
            {},
            ...numberNames.flatMap((name) =>
                awkwardNumbers.map((value) => ({ [name]: value })),
            ),
            ...awkwardTexts.map((text) => ({ url: text, protocols: text })),
        ];

        for (const variant of variants) {
            const options = Object.freeze({
                ...base,
                ...variant,
            }) as Parameters<typeof websocketTopic.createWebSocketClient>[0];
            try {
                const client = websocketTopic.createWebSocketClient(options);
                for (const text of awkwardTexts) client.send(text);
                client.reconnect();
                client.close(Object.freeze({ reason: "done" }));
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
            }
        }
    });
});
