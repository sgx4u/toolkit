// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import { createServer } from "node:http";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import type { Server } from "node:http";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import type { AddressInfo } from "node:net";
// eslint-disable-next-line no-restricted-imports -- this test needs a real server
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createFetchClient } from "./index.js";
import type { BodyProgressType } from "./index.js";

/** Cases that only a real server and the real `fetch` of Node can show. */

const large = JSON.stringify("a".repeat(100_000));
const seen: (string | undefined)[] = [];
let cuts = 0;
let server: Server;
let other: Server;
let base = "";
let otherBase = "";

function listen(target: Server): Promise<string> {
    return new Promise((resolve) => {
        target.listen(0, "127.0.0.1", () => {
            resolve(
                `http://127.0.0.1:${(target.address() as AddressInfo).port}`,
            );
        });
    });
}

beforeAll(async () => {
    other = createServer((request, response) => {
        seen.push(request.headers.authorization);
        seen.push(request.headers["x-api-key"] as string | undefined);
        response.end("1");
    });
    otherBase = await listen(other);
    server = createServer((request, response) => {
        if (request.url === "/gzip") {
            const packed = gzipSync(large);
            response.writeHead(200, {
                "content-encoding": "gzip",
                "content-length": packed.length,
            });
            response.end(packed);
        } else if (request.url === "/cut") {
            cuts += 1;
            response.writeHead(200, { "content-length": "100" });
            response.write("12");
            if (cuts === 1) setTimeout(() => response.destroy(), 5);
            else response.end("3".repeat(98));
        } else if (request.url === "/redirect") {
            response.writeHead(302, { location: `${otherBase}/x` });
            response.end();
        } else {
            const chunks: Buffer[] = [];
            request.on("data", (chunk: Buffer) => chunks.push(chunk));
            request.on("end", () => {
                response.end(
                    JSON.stringify({
                        method: request.method,
                        body: Buffer.concat(chunks).toString(),
                    }),
                );
            });
        }
    });
    base = await listen(server);
});

afterAll(() => {
    for (const target of [server, other]) {
        target.closeAllConnections();
        target.close();
    }
});

describe("with a real server", () => {
    it("sends JSON and a stream", async () => {
        const api = createFetchClient({ base });

        await expect(api({ method: "patch", json: [1] })).resolves.toEqual({
            method: "PATCH",
            body: "[1]",
        });
        await expect(
            api({ method: "POST", body: new Blob(["hi"]).stream() }),
        ).resolves.toEqual({ method: "POST", body: "hi" });
    });

    it("counts decoded bytes and gives no total for gzip", async () => {
        const api = createFetchClient({ base });
        const events: BodyProgressType[] = [];
        const value = await api({
            path: "/gzip",
            onProgress: (event) => events.push(event),
        });

        expect(value).toHaveLength(100_000);
        expect(events.at(-1)).toEqual({
            loaded: large.length,
            total: undefined,
        });
    });

    it("stops a gzip body that unpacks above the limit", async () => {
        const api = createFetchClient({ base, maximumSize: 1000 });

        await expect(api({ path: "/gzip" })).rejects.toMatchObject({
            details: { reason: "too-large", maximumSize: 1000 },
        });
    });

    it("sends again when the connection is cut in the body", async () => {
        const onRetry = vi.fn();
        const api = createFetchClient({
            base,
            baseDelay: 1,
            hooks: [{ onRetry }],
        });

        await expect(api({ path: "/cut", as: "text" })).resolves.toBe(
            `12${"3".repeat(98)}`,
        );
        expect(onRetry).toHaveBeenCalledOnce();
    });

    it("drops Authorization on a redirect to another origin", async () => {
        const api = createFetchClient({
            base,
            headers: { authorization: "Bearer t", "x-api-key": "k" },
        });

        await expect(api({ path: "/redirect" })).resolves.toBe(1);
        expect(seen).toEqual([undefined, "k"]);
        await expect(
            api({ path: "/redirect", init: { redirect: "error" } }),
        ).rejects.toThrow(TypeError);
    });
});
