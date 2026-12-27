import { describe, expect, it } from "vitest";
import { createWebSocketClient } from "./index.js";

/**
 * The most one run may take. A queue or a flush whose time grows with the
 * square of the count takes far longer than this.
 */
const timeLimitMs = 2000;
const count = 200_000;

describe("hostile input", () => {
    it("queues and flushes many messages in time", () => {
        const listeners = new Map<string, (event: unknown) => void>();
        let sent = 0;
        const socket = {
            readyState: 0,
            protocol: "",
            binaryType: "blob",
            send: () => {
                sent += 1;
            },
            close: () => {},
            addEventListener: (
                type: string,
                listener: (event: unknown) => void,
            ) => {
                listeners.set(type, listener);
            },
        };
        const started = performance.now();
        const client = createWebSocketClient({
            url: "ws://test",
            createSocket: () => socket,
            maximumQueueSize: Infinity,
            getHeartbeat: () => "ping",
        });

        for (let index = 0; index < count; index += 1) client.send("x");
        socket.readyState = 1;
        listeners.get("open")?.({});
        for (let index = 0; index < count; index += 1) {
            listeners.get("message")?.({ data: "y" });
        }
        client.close();

        expect(sent).toBe(count);
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
