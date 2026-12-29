// eslint-disable-next-line no-restricted-imports -- a disk that fails a write
import { randomUUID } from "node:crypto";
// eslint-disable-next-line no-restricted-imports -- a disk that fails a write
import { createWriteStream } from "node:fs";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import { createServer, request } from "node:http";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import type { IncomingMessage } from "node:http";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import type { AddressInfo } from "node:net";
// eslint-disable-next-line no-restricted-imports -- a disk that fails a write
import { tmpdir } from "node:os";
// eslint-disable-next-line no-restricted-imports -- a disk that fails a write
import { join } from "node:path";
// eslint-disable-next-line no-restricted-imports -- a disk that fails a write
import { Readable } from "node:stream";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import { finished, pipeline } from "node:stream/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MultipartError, readMultipart } from "./index.js";

/** Cases that only a real server and a real Node request can show. */

const contentType = "multipart/form-data; boundary=b";
const start =
    '--b\r\nContent-Disposition: form-data; name="f"; filename="a"\r\n\r\n';

/** What the server does with the next request. */
let handle: (incoming: IncomingMessage) => Promise<string>;
let url = "";
/** Whether the rest of a refused request is read before the answer. */
let isDrained = false;

const server = createServer((incoming, response) => {
    handle(incoming).then(
        (text) => response.end(text),
        async (error: unknown) => {
            if (isDrained) {
                incoming.resume();
                await finished(incoming).catch(() => undefined);
            }
            response.writeHead(MultipartError.is(error) ? 413 : 500);
            response.end(String(error));
        },
    );
});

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

/** Reads every part, with the size of each file. */
async function readSizes(
    incoming: IncomingMessage,
    maximumTotalSize?: number,
): Promise<string> {
    const sizes = [];
    for await (const part of readMultipart({
        source: incoming,
        ...(maximumTotalSize === undefined ? {} : { maximumTotalSize }),
    })) {
        sizes.push(
            part.type === "field"
                ? `${part.name}=${part.value}`
                : `${part.name}:${(await new Response(part.stream).arrayBuffer()).byteLength}`,
        );
    }

    return sizes.join();
}

describe("a Node request", () => {
    it("reads an upload, also when a framework set a body", async () => {
        handle = (incoming) => readSizes(Object.assign(incoming, { body: {} }));
        const form = new FormData();
        form.append("a", "1");
        form.append("f", new File(["x".repeat(1_000_000)], "big.txt"));
        const response = await fetch(url, { method: "POST", body: form });

        await expect(response.text()).resolves.toBe("a=1,f:1000000");
    });

    it("loses nothing to a reader that is slower than the client", async () => {
        handle = async (incoming) => {
            let size = 0;
            for await (const part of readMultipart({ source: incoming })) {
                if (part.type !== "file") continue;
                for await (const piece of part.stream) {
                    size += piece.length;
                    // The client goes on sending meanwhile.
                    await new Promise((resolve) => setTimeout(resolve, 2));
                }
            }

            return String(size);
        };
        const form = new FormData();
        form.append("f", new File(["x".repeat(3_000_000)], "big.txt"));
        const response = await fetch(url, { method: "POST", body: form });

        await expect(response.text()).resolves.toBe("3000000");
    });

    it("can still answer a client that is sending too much", async () => {
        handle = (incoming) => readSizes(incoming, 100_000);
        const client = request(url, {
            method: "POST",
            headers: { "content-type": contentType },
        });
        const chunk = "x".repeat(16_384);
        client.on("error", () => undefined);
        client.write(start);
        const sending = setInterval(() => client.write(chunk), 1);
        const [status, text] = await new Promise<[number, string]>(
            (resolve) => {
                client.on("response", (response) => {
                    let body = "";
                    response.setEncoding("utf8");
                    response.on("data", (data: string) => (body += data));
                    response.on("end", () =>
                        resolve([response.statusCode!, body]),
                    );
                });
            },
        );
        clearInterval(sending);
        client.destroy();

        expect(status).toBe(413);
        expect(text).toContain("maximumTotalSize");
    });

    it("answers a client with a body in flight once the rest is read", async () => {
        handle = (incoming) => readSizes(incoming, 100_000);
        isDrained = true;
        for (let post = 0; post < 5; post += 1) {
            const form = new FormData();
            form.append("f", new File(["x".repeat(20_000_000)], "big.txt"));
            const response = await fetch(url, { method: "POST", body: form });

            expect(response.status).toBe(413);
            await response.text();
        }
        isDrained = false;
    });

    it("can answer a stalled upload at once after an abort", async () => {
        handle = async (incoming) => {
            for await (const part of readMultipart({
                source: incoming,
                signal: AbortSignal.timeout(50),
            })) {
                if (part.type === "file") {
                    await new Response(part.stream).text();
                }
            }

            return "read to the end";
        };
        const client = request(url, {
            method: "POST",
            headers: { "content-type": contentType },
        });
        client.on("error", () => undefined);
        client.write(`${start}half a file`);
        const status = await new Promise<number>((resolve) => {
            client.on("response", (response) => resolve(response.statusCode!));
        });
        client.destroy();

        expect(status).toBe(500);
    });

    it("refuses a declared length above the total", async () => {
        handle = (incoming) => readSizes(incoming, 10);
        const response = await fetch(url, {
            method: "POST",
            body: new Blob([start], { type: contentType }),
        });

        expect(response.status).toBe(413);
    });

    it.each(["an abort", "a disconnect"])(
        "rejects when the upload ends in %s",
        async (how) => {
            const controller = new AbortController();
            const result = new Promise<unknown>((resolve) => {
                handle = async (incoming) => {
                    try {
                        for await (const part of readMultipart({
                            source: incoming,
                            signal: controller.signal,
                        })) {
                            if (part.type !== "file") continue;
                            const read = new Response(part.stream).text();
                            setTimeout(() => {
                                if (how === "an abort") {
                                    controller.abort("stopped");
                                } else {
                                    client.destroy();
                                }
                            }, 20);
                            await read;
                        }
                        resolve("read to the end");
                    } catch (error) {
                        resolve(error);
                    }

                    return "";
                };
            });
            const client = request(url, {
                method: "POST",
                headers: { "content-type": contentType },
            });
            client.on("error", () => undefined);
            client.write(`${start}half a file`);
            const error = await result;
            client.destroy();

            if (how === "an abort") expect(error).toBe("stopped");
            else expect(error).toMatchObject({ code: "ECONNRESET" });
        },
    );

    /** Sends the start of a file, and the rest of a large one a moment later. */
    async function sendSlowly(): Promise<[number, string]> {
        const client = request(url, {
            method: "POST",
            headers: { "content-type": contentType },
        });
        client.on("error", () => undefined);
        client.write(`${start}01234`);
        const rest = setTimeout(
            () => client.end(`${"x".repeat(6_500_000)}\r\n--b--`),
            200,
        );
        const answer = await new Promise<[number, string]>((resolve) => {
            client.on("response", (response) => {
                let body = "";
                response.setEncoding("utf8");
                response.on("data", (data: string) => (body += data));
                response.on("end", () => resolve([response.statusCode!, body]));
            });
        });
        clearTimeout(rest);
        client.destroy();

        return answer;
    }

    /** Reads the start of the file and leaves a read of the rest under way. */
    async function readAhead(stream: ReadableStream<Uint8Array>) {
        const reader = stream.getReader();
        await reader.read();
        reader.read().catch(() => undefined);
    }

    it.each(["throws", "breaks", "fails to write to disk"])(
        "is drained and answered when a consumer %s with a read under way",
        async (how) => {
            handle = async (incoming) => {
                let outcome = "left";
                try {
                    for await (const part of readMultipart({
                        source: incoming,
                    })) {
                        if (part.type !== "file") continue;
                        if (how === "fails to write to disk") {
                            await pipeline(
                                Readable.fromWeb(
                                    part.stream as Parameters<
                                        typeof Readable.fromWeb
                                    >[0],
                                ),
                                createWriteStream(
                                    join(tmpdir(), randomUUID(), "file"),
                                ),
                            );
                        }
                        await readAhead(part.stream);
                        if (how === "throws") throw new Error("thrown");
                        break;
                    }
                } catch (error) {
                    outcome = (error as { code?: string }).code ?? "thrown";
                }
                incoming.resume();
                await finished(incoming);

                return outcome;
            };

            const outcomes = {
                throws: "thrown",
                breaks: "left",
                "fails to write to disk": "ENOENT",
            };

            await expect(sendSlowly()).resolves.toEqual([
                200,
                outcomes[how as keyof typeof outcomes],
            ]);
        },
    );

    it.each(["destroyed during a read", "destroyed", "lost", "ended"])(
        "settles when the request is %s between parts",
        async (how) => {
            const result = new Promise<unknown>((resolve) => {
                handle = async (incoming) => {
                    try {
                        if (how === "ended") {
                            incoming.push(null);
                            incoming.resume();
                            await finished(incoming);
                        }
                        for await (const part of readMultipart({
                            source: incoming,
                        })) {
                            if (part.type !== "file") continue;
                            if (how === "destroyed") incoming.destroy();
                            if (how === "lost") {
                                client.destroy();
                                await new Promise((closed) =>
                                    incoming.once("close", closed),
                                );
                            }
                            if (how === "destroyed during a read") {
                                setTimeout(() => incoming.destroy(), 20);
                            }
                            await new Response(part.stream).text();
                        }
                        resolve("read to the end");
                    } catch (error) {
                        resolve(error);
                    }

                    return "";
                };
            });
            const client = request(url, {
                method: "POST",
                headers: { "content-type": contentType },
            });
            client.on("error", () => undefined);
            client.write(how === "ended" ? "" : `${start}half a file`);
            client.flushHeaders();
            const error = await result;
            client.destroy();

            expect(error).toMatchObject(
                how === "lost"
                    ? { code: "ECONNRESET" }
                    : how === "ended"
                      ? { details: { reason: "incomplete" } }
                      : {
                            message:
                                "readMultipart: source closed before its end",
                        },
            );
        },
    );

    it("refuses a request that was already read", async () => {
        handle = async (incoming) => {
            for await (const chunk of incoming) void chunk;

            return readSizes(incoming);
        };
        const response = await fetch(url, {
            method: "POST",
            body: new Blob(["--b--"], { type: contentType }),
        });

        await expect(response.text()).resolves.toContain("RangeError");
    });
});
