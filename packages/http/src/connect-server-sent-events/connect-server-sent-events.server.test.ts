// The test needs a real HTTP server; the function itself uses none.
/* eslint-disable no-restricted-imports */
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
/* eslint-enable no-restricted-imports */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createServerSentEventChannel } from "../create-server-sent-event-channel/create-server-sent-event-channel.js";
import { createServerSentEventResponse } from "../create-server-sent-event-response/create-server-sent-event-response.js";
import { readServerSentEvents } from "../read-server-sent-events/read-server-sent-events.js";
import { connectServerSentEvents } from "./connect-server-sent-events.js";

let server: ReturnType<typeof createServer> | undefined;

/** Starts a server on a free port and returns its address. */
async function listen(
    handle: (request: IncomingMessage, response: ServerResponse) => void,
): Promise<string> {
    server = createServer(handle);
    await new Promise<void>((resolve) =>
        server!.listen(0, "127.0.0.1", resolve),
    );
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
}

/** Sends a web response through a Node response. */
function send(response: Response, target: ServerResponse): void {
    target.writeHead(response.status, Object.fromEntries(response.headers));
    target.flushHeaders();
    const body = Readable.fromWeb(
        response.body as Parameters<typeof Readable.fromWeb>[0],
    );
    body.on("error", () => target.destroy());
    target.on("close", () => body.destroy());
    body.pipe(target);
}

afterEach(async () => {
    server?.closeAllConnections();
    await new Promise((resolve) => server?.close(resolve) ?? resolve(null));
    server = undefined;
});

describe("connectServerSentEvents with a real server", () => {
    it("takes up a channel again after the connection is lost", async () => {
        const channel = createServerSentEventChannel();
        const seenIds: (string | undefined)[] = [];
        let connection: ServerResponse | undefined;
        const url = await listen((request, response) => {
            const lastEventId = request.headers["last-event-id"] as
                string | undefined;
            seenIds.push(lastEventId);
            connection = response;
            send(
                createServerSentEventResponse({
                    events: channel.subscribe({ lastEventId }),
                }),
                response,
            );
        });
        channel.publish({ data: "seen", id: "0" });
        channel.publish({ data: "before", id: "1" });

        const data: (string | undefined)[] = [];
        const events = connectServerSentEvents({
            url,
            baseDelay: 5,
            lastEventId: "0",
        });
        for await (const event of events) {
            data.push(event.data);
            if (event.data === "before") {
                channel.publish({ data: "héllo 👋\nline", id: "é1" });
            } else if (data.length === 2) {
                connection!.destroy();
                channel.publish({ data: "while away", id: "2" });
            } else break;
        }

        expect(data).toEqual(["before", "héllo 👋\nline", "while away"]);
        // Node reads header bytes as Latin-1, and the client sends UTF-8.
        expect(
            seenIds.map((id) =>
                Buffer.from(id ?? "", "latin1").toString("utf8"),
            ),
        ).toEqual(["0", "é1"]);
    });

    it("posts a body, reads the answer once and stops", async () => {
        let requests = 0;
        const url = await listen((request, response) => {
            requests += 1;
            let body = "";
            request.on("data", (chunk) => (body += chunk));
            request.on("end", () =>
                send(
                    createServerSentEventResponse({
                        events: [{ data: `${request.method} ${body}` }],
                    }),
                    response,
                ),
            );
        });

        const data: string[] = [];
        for await (const event of connectServerSentEvents({
            url,
            method: "POST",
            body: "hello",
        })) {
            data.push(event.data);
        }
        expect(data).toEqual(["POST hello"]);
        expect(requests).toBe(1);

        const response = await fetch(url, { method: "POST", body: "again" });
        for await (const event of readServerSentEvents({ source: response })) {
            expect(event.data).toBe("POST again");
        }
    });

    it("counts keep-alives, and reconnects without them", async () => {
        let requests = 0;
        const url = await listen((_request, response) => {
            requests += 1;
            if (requests === 3) {
                response.writeHead(204).end();
                return;
            }
            send(
                createServerSentEventResponse({
                    events: new ReadableStream(),
                    heartbeatInterval: requests === 1 ? 20 : Infinity,
                }),
                response,
            );
        });
        const controller = new AbortController();
        const reconnects: unknown[] = [];
        const events = connectServerSentEvents({
            url,
            baseDelay: 5,
            idleTimeout: 200,
            signal: controller.signal,
            onReconnect: ({ error }) => reconnects.push(error),
        });
        const done = events.next();

        await new Promise((resolve) => setTimeout(resolve, 500));
        // The keep-alives of the first connection kept it open.
        expect(requests).toBe(1);
        server!.closeAllConnections();
        await expect(done).resolves.toMatchObject({ done: true });
        expect(requests).toBe(3);
        expect(reconnects).toHaveLength(2);
        expect(reconnects[1]).toMatchObject({ name: "TimeoutError" });
    });

    it("closes the subscription when the client leaves", async () => {
        const cancel = vi.fn();
        const url = await listen((_request, response) => {
            send(
                createServerSentEventResponse({
                    events: new ReadableStream({
                        start: (controller) =>
                            controller.enqueue({ data: "a" }),
                        cancel,
                    }),
                }),
                response,
            );
        });
        for await (const event of connectServerSentEvents({ url })) {
            expect(event.data).toBe("a");
            break;
        }
        await vi.waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    });
});
