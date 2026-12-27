// The test needs a real server; the client itself uses no Node.
/* eslint-disable no-restricted-imports */
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, Server } from "node:http";
import type { AddressInfo, Socket } from "node:net";
/* eslint-enable no-restricted-imports */
import { afterEach, describe, expect, it } from "vitest";
import { createWebSocketClient } from "./create-web-socket-client.js";
import type { WebSocketLikeType } from "./create-web-socket-client.type.js";

/** The fixed text of RFC 6455 that a server joins to the key. */
const acceptGuid = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

let server: Server | undefined;
const connections = new Set<Socket>();
const paths: string[] = [];

/** Writes one unmasked frame of at most 125 bytes. */
function writeFrame(socket: Socket, opcode: number, payload: Buffer): void {
    socket.write(
        Buffer.concat([Buffer.from([0x80 | opcode, payload.length]), payload]),
    );
}

/** Answers the upgrade, then echoes or does what the path asks. */
function handleUpgrade(request: IncomingMessage, socket: Socket): void {
    const path = request.url ?? "";
    paths.push(path);
    connections.add(socket);
    socket.on("error", () => socket.destroy());
    if (path === "/refuse") {
        socket.end("HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n");
        return;
    }
    const accept = createHash("sha1")
        .update(`${request.headers["sec-websocket-key"]}${acceptGuid}`)
        .digest("base64");
    const protocol = request.headers["sec-websocket-protocol"]?.split(",")[0];
    socket.write(
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n" +
            `Connection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n` +
            (protocol ? `Sec-WebSocket-Protocol: ${protocol}\r\n` : "") +
            "\r\n",
    );
    if (path === "/forbid") {
        writeFrame(socket, 8, Buffer.from([0x0b, 0xbb]));
        socket.end();
        return;
    }
    // Every frame here is shorter than 126 bytes, so its header is 6 bytes.
    socket.on("data", (chunk: Buffer) => {
        let rest = chunk;
        while (rest.length >= 6) {
            const opcode = rest[0]! & 0x0f;
            const length = rest[1]! & 0x7f;
            const mask = rest.subarray(2, 6);
            const payload = Buffer.from(
                rest
                    .subarray(6, 6 + length)
                    .map((byte, i) => byte ^ mask[i % 4]!),
            );
            rest = rest.subarray(6 + length);
            if (path === "/drop?token=1") return void socket.destroy();
            writeFrame(socket, opcode, payload);
            if (opcode === 8) socket.end();
        }
    });
}

/** Starts the server and returns its address. */
async function listen(): Promise<string> {
    server = createServer();
    server.on("upgrade", handleUpgrade);
    await new Promise<void>((resolve) =>
        server!.listen(0, "127.0.0.1", resolve),
    );
    return `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

afterEach(async () => {
    for (const connection of connections) connection.destroy();
    connections.clear();
    paths.length = 0;
    await new Promise((resolve) => server?.close(resolve));
});

describe("createWebSocketClient with a real server", () => {
    it("echoes text and bytes and takes the protocol", async () => {
        const base = await listen();
        // Node's own socket fits the structural type.
        const made: WebSocketLikeType[] = [];
        const client = createWebSocketClient({
            url: `${base}/echo`,
            protocols: ["chat", "other"],
            createSocket: ({ url, protocols }) => {
                const socket = new WebSocket(url, protocols);
                made.push(socket);
                return socket;
            },
        });
        const received: (string | ArrayBuffer)[] = [];
        const opened: string[] = [];
        client.on("open", ({ protocol }) => opened.push(protocol));
        client.on("message", (message) => received.push(message));

        client.send("héllo");
        client.send(new Uint8Array([1, 2, 3]));
        await expect.poll(() => received.length).toBe(2);
        client.close();

        expect(opened).toEqual(["chat"]);
        expect(received[0]).toBe("héllo");
        expect(new Uint8Array(received[1] as ArrayBuffer)).toEqual(
            new Uint8Array([1, 2, 3]),
        );
        expect(made).toHaveLength(1);
    });

    it("sees a refused handshake as 1006", async () => {
        const base = await listen();
        const client = createWebSocketClient({
            url: `${base}/refuse`,
            maximumAttempts: 1,
            baseDelay: 10,
        });
        const codes: number[] = [];
        client.on("disconnect", ({ code }) => codes.push(code));

        await expect.poll(() => client.getState()).toBe("closed");

        expect(codes).toEqual([1006, 1006]);
    });

    it("stops when the server closes with 3003", async () => {
        const base = await listen();
        const client = createWebSocketClient({ url: `${base}/forbid` });
        const ends: unknown[] = [];
        client.on("disconnect", ({ code, reconnect }) =>
            ends.push([code, reconnect]),
        );

        await expect.poll(() => client.getState()).toBe("closed");

        expect(ends).toEqual([[3003, undefined]]);
    });

    it("reconnects with a new token after a destroyed connection", async () => {
        const base = await listen();
        let token = 0;
        const client = createWebSocketClient({
            url: () => `${base}/drop?token=${(token += 1)}`,
            baseDelay: 10,
        });
        const received: unknown[] = [];
        client.on("message", (message) => received.push(message));
        client.on("open", () => client.send(`hello ${token}`));

        await expect.poll(() => received).toEqual(["hello 2"]);
        client.close();

        expect(paths).toEqual(["/drop?token=1", "/drop?token=2"]);
    });
});
