import { spawn } from "node:child_process";
import { createServer } from "node:http";
import type {
    IncomingHttpHeaders,
    IncomingMessage,
    Server,
    ServerResponse,
} from "node:http";
import { createServer as createTlsServer } from "node:https";
import { createConnection, createServer as createTcpServer } from "node:net";
import type { AddressInfo, LookupFunction } from "node:net";
import { connect as connectTls } from "node:tls";
import { fileURLToPath } from "node:url";
import {
    brotliCompressSync,
    deflateRawSync,
    deflateSync,
    gzipSync,
} from "node:zlib";
import { ResponseBodyError } from "../response-body-error/response-body-error.js";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { fetchPublicUrl, PublicUrlError } from "../node.js";
import { fetchThrough } from "./fetch-public-url.js";
import type { ConnectType } from "./fetch-public-url.js";
import type { FetchPublicUrlArgumentsType } from "./fetch-public-url.type.js";

/*
 * The server is local and the address check is the real one. A fake DNS goes in
 * through the public `lookup` option, and `connect`, below the check, asks it
 * for the address as Node does and then dials the local server.
 */

const publicAddress = "93.184.215.14";
const records: Record<string, string[]> = {
    "a.test": [publicAddress],
    "b.test": [publicAddress],
    "internal.test": ["10.0.0.5"],
    "mixed.test": [publicAddress, "127.0.0.1"],
    "azure.test": ["::ffff:168.63.129.16"],
    "empty.test": [],
};
const asked: string[] = [];
const approved: string[] = [];

/** Answers from `records` and notes the name. */
const fakeLookup: LookupFunction = (hostname, _options, callback) => {
    asked.push(hostname);
    const addresses = (records[hostname] ?? []).map((address) => ({
        address,
        family: address.includes(":") ? 6 : 4,
    }));
    process.nextTick(callback, null, addresses);
};

type Seen = {
    method: string;
    url: string;
    headers: IncomingHttpHeaders;
    body: string;
};
const seen: Seen[] = [];
type Handler = (response: ServerResponse, request: IncomingMessage) => void;
let handle: Handler = (response) => response.end("ok");
let server: Server;
let port = 0;

/** Listens on a free local port and resolves to it. */
function listen(target: {
    listen: Server["listen"];
    address: Server["address"];
}): Promise<number> {
    return new Promise((resolve) => {
        target.listen(0, "127.0.0.1", () => {
            resolve((target.address() as AddressInfo).port);
        });
    });
}

/** Resolves through the checked `lookup`, then dials the local server. */
const connect: ConnectType = (options, callback) => {
    const { host, lookup } = options as {
        host: string;
        lookup: LookupFunction;
    };
    /** Connects over TLS to the local server, with `extra` options. */
    const dial = () => createConnection({ host: "127.0.0.1", port });
    if (/^[\d.]+$|:/.test(host)) {
        approved.push(host);
        return dial();
    }
    lookup(host, { all: true }, (error, addresses) => {
        if (error) {
            callback!(error, undefined as never);
            return;
        }
        approved.push((addresses as { address: string }[])[0]!.address);
        callback!(null, dial());
    });
    return undefined;
};

/** Fetches `a.test`, or what `input` says, through the test connection. */
function get(input: Partial<FetchPublicUrlArgumentsType> = {}) {
    return fetchThrough(
        { url: "http://a.test/", lookup: fakeLookup, ...input },
        connect,
    );
}

/** A handler that redirects. */
function redirect(status: number, location: string): Handler {
    return (response) => {
        response.writeHead(status, { location }).end();
    };
}

/** Answers the first request with `first` and the others with `ok`. */
function once(first: Handler): Handler {
    let count = 0;
    return (response, request) => {
        count += 1;
        if (count === 1) first(response, request);
        else response.end("ok");
    };
}

/** A handler that answers 200 with these headers and bytes. */
function send(
    headers: Record<string, string>,
    body: Uint8Array | string,
): Handler {
    return (response) => {
        response.writeHead(200, headers).end(body);
    };
}

beforeAll(async () => {
    server = createServer((request, response) => {
        const chunks: Buffer[] = [];
        request.on("data", (chunk: Buffer) => chunks.push(chunk));
        request.on("end", () => {
            seen.push({
                method: request.method!,
                url: request.url!,
                headers: request.headers,
                body: Buffer.concat(chunks).toString(),
            });
            handle(response, request);
        });
    });
    port = await listen(server);
});

afterAll(() => {
    server.closeAllConnections();
    server.close();
});

beforeEach(() => {
    seen.length = 0;
    asked.length = 0;
    approved.length = 0;
    handle = (response) => response.end("ok");
});

describe("fetchPublicUrl", () => {
    it("returns a Response with its url and body", async () => {
        const response = await get({ url: "http://a.test/p?q=1#part" });

        expect(response).toBeInstanceOf(Response);
        expect(response.status).toBe(200);
        expect(response.url).toBe("http://a.test/p?q=1");
        expect(response.redirected).toBe(false);
        await expect(response.text()).resolves.toBe("ok");
        expect(seen[0]).toMatchObject({ method: "GET", url: "/p?q=1" });
        expect(seen[0]!.headers.host).toBe("a.test");
        expect(seen[0]!.headers["accept-encoding"]).toBe("gzip, deflate, br");
        expect(approved).toEqual([publicAddress]);
    });

    it("keeps any status and every Set-Cookie line", async () => {
        handle = (response) => {
            response.writeHead(404, "Gone away", {
                "set-cookie": ["a=1", "b=2"],
            });
            response.end("no");
        };
        const response = await get();

        expect(response.status).toBe(404);
        expect(response.statusText).toBe("Gone away");
        expect(response.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    });

    it("sends the method, headers and body", async () => {
        await get({
            method: "post",
            headers: [["x-a", "1"]],
            body: "né",
        });
        await get({
            method: "DELETE",
            headers: new Headers({ "x-b": "2" }),
            body: new Uint8Array([104, 105]),
        });
        await get({
            headers: { "x-c": "3", "x-d": undefined, "accept-encoding": "br" },
        });
        await get({ method: "POST" });

        expect(seen[0]).toMatchObject({ method: "POST", body: "né" });
        expect(seen[0]!.headers["content-length"]).toBe("3");
        expect(seen[0]!.headers["content-type"]).toBeUndefined();
        expect(seen[0]!.headers["x-a"]).toBe("1");
        expect(seen[1]).toMatchObject({ method: "DELETE", body: "hi" });
        expect(seen[2]!.headers).toMatchObject({
            "x-c": "3",
            "accept-encoding": "br",
        });
        expect(seen[2]!.headers).not.toHaveProperty("x-d");
        expect(seen[3]!.headers["content-length"]).toBe("0");
    });

    it.each([
        [{ url: "nonsense" }, "invalid-url"],
        [{ url: "file:///etc/passwd" }, "scheme"],
        [{ url: "http://user:secret@a.test/" }, "credentials"],
        [{ url: "http://a.test:8080/" }, "port"],
        [{ url: "http://169.254.169.254/latest/meta-data" }, "private-address"],
        [{ url: "http://[::1]/" }, "private-address"],
        [{ url: "http://168.63.129.16/" }, "private-address"],
        [{ url: "http://internal.test/" }, "private-address"],
        [{ url: "http://mixed.test/" }, "private-address"],
        [{ url: "http://azure.test/" }, "private-address"],
        [{ isUrlAllowed: () => false }, "not-allowed"],
    ] as const)("refuses %o", async (input, reason) => {
        await expect(get(input)).rejects.toMatchObject({
            name: "PublicUrlError",
            details: { reason },
        });
        expect(seen).toHaveLength(0);
        expect(approved).toHaveLength(0);
    });

    it("keeps credentials, path, query and address out of the error", async () => {
        const error = await get({
            url: "http://internal.test/path-x?key=query-x",
        }).catch((thrown: unknown) => thrown);
        const credentials = await get({
            url: "http://user:secret@a.test/",
        }).catch((thrown: unknown) => thrown);

        expect(PublicUrlError.is(error)).toBe(true);
        expect((error as InstanceType<typeof PublicUrlError>).details).toEqual({
            reason: "private-address",
            hostname: "internal.test",
        });
        for (const thrown of [error, credentials]) {
            const text = `${(thrown as Error).message} ${JSON.stringify(thrown)}`;
            expect(text).not.toMatch(/path-x|query-x|10\.0\.0\.5|secret|user/);
        }
    });

    it("gives ENOTFOUND for a name without an address", async () => {
        await expect(get({ url: "http://empty.test/" })).rejects.toMatchObject({
            code: "ENOTFOUND",
        });
    });

    it.each(["localhost", "127.0.0.1"])(
        "never reaches a local server at %s",
        async (host) => {
            await expect(
                fetchPublicUrl({
                    url: `http://${host}:${port}/`,
                    allowedPorts: [port],
                }),
            ).rejects.toMatchObject({
                details: { reason: "private-address" },
            });
            expect(seen).toHaveLength(0);
        },
    );

    it("connects to a public IPv6 host without brackets", async () => {
        await get({ url: "http://[2606:4700:4700::1111]/" });

        expect(approved).toEqual(["2606:4700:4700::1111"]);
        expect(seen[0]!.headers.host).toBe("[2606:4700:4700::1111]");
    });

    it("resolves once per hop, so a name cannot be rebound", async () => {
        let answers = 0;
        const lookup: LookupFunction = (_host, _options, callback) => {
            answers += 1;
            callback(null, [
                {
                    address: answers === 1 ? publicAddress : "127.0.0.1",
                    family: 4,
                },
            ]);
        };
        await get({ lookup });
        expect(answers).toBe(1);

        answers = 0;
        handle = once(redirect(302, "/next"));
        await expect(get({ lookup })).rejects.toMatchObject({
            details: { reason: "private-address" },
        });
        expect(answers).toBe(2);
    });

    it.each([
        [
            "",
            { method: "GET", body: "x" },
            "method must be one that takes a body, received GET with a body",
        ],
        [
            "",
            { method: "head", body: "x" },
            "method must be one that takes a body, received HEAD with a body",
        ],
        [
            "",
            { method: "trace" },
            'method must be an HTTP method other than CONNECT, TRACE and TRACK, received "trace"',
        ],
        [
            "",
            { method: "a b" },
            'method must be an HTTP method other than CONNECT, TRACE and TRACK, received "a b"',
        ],
        [
            "",
            { maximumRedirects: -1 },
            "maximumRedirects must be a whole number of 0 or more, received -1",
        ],
        [
            "",
            { maximumRedirects: Infinity },
            "maximumRedirects must be a whole number of 0 or more, received Infinity",
        ],
        [
            "",
            { maximumSize: Number.NaN },
            "maximumSize must be 0 or more, received NaN",
        ],
        ["", { timeout: -5 }, "timeout must be 0 or more, received -5"],
        [
            "",
            { allowedPorts: [0] },
            "allowedPorts must be ports from 1 to 65535, received 0",
        ],
        [
            "",
            { headers: { Host: "x" } },
            "headers must not set the connection, received host",
        ],
        [
            "",
            { headers: { "Proxy-Authorization": "x" } },
            "headers must not set the connection, received proxy-authorization",
        ],
        [
            "",
            { headers: { "content-length": "1" } },
            "headers must not set the connection, received content-length",
        ],
        [
            "",
            { headers: { "a b": "secret" } },
            "headers must be valid header names and values, received one that is not",
        ],
        [
            "",
            { headers: { a: "se\ncret" } },
            "headers must be valid header names and values, received one that is not",
        ],
        [
            "",
            { headers: { a: "se\u0001cret" } },
            "headers must be valid header names and values, received one that is not",
        ],
    ])("throws a RangeError %s%o", async (_, input, message) => {
        await expect(get(input)).rejects.toThrow(
            new RangeError(`fetchPublicUrl: ${message}`),
        );
    });

    it("asks isUrlAllowed with a copy on every hop", async () => {
        handle = once(redirect(302, "http://b.test/"));
        const hosts: string[] = [];
        await get({
            isUrlAllowed: (url) => {
                hosts.push(url.hostname);
                url.hostname = "10.0.0.1";
                return true;
            },
        });

        expect(hosts).toEqual(["a.test", "b.test"]);
        expect(seen[1]!.headers.host).toBe("b.test");
    });
});

/*
 * The method and body table of WPT fetch/api/redirect/redirect-method.any.js
 * (https://github.com/web-platform-tests/wpt), copyright web-platform-tests
 * contributors, under the BSD-3-Clause licence, with PROPFIND in place of the
 * made-up method TESTING, which the server of Node refuses:
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 * 1. Redistributions of source code must retain the above copyright notice,
 * this list of conditions and the following disclaimer. 2. Redistributions in
 * binary form must reproduce the above copyright notice, this list of
 * conditions and the following disclaimer in the documentation and/or other
 * materials provided with the distribution. 3. Neither the name of the
 * copyright holder nor the names of its contributors may be used to endorse or
 * promote products derived from this software without specific prior written
 * permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */
describe("redirects", () => {
    it.each([
        [301, "GET", "GET"],
        [301, "POST", "GET"],
        [301, "HEAD", "HEAD"],
        [302, "GET", "GET"],
        [302, "POST", "GET"],
        [302, "HEAD", "HEAD"],
        [303, "GET", "GET"],
        [303, "POST", "GET"],
        [303, "HEAD", "HEAD"],
        [303, "PROPFIND", "GET"],
        [307, "GET", "GET"],
        [307, "POST", "POST"],
        [307, "HEAD", "HEAD"],
        [308, "POST", "POST"],
    ])("%i turns %s into %s", async (status, method, expected) => {
        handle = once(redirect(status, "/next"));
        const body = ["POST", "PROPFIND"].includes(method)
            ? "my body"
            : undefined;
        const response = await get({
            method,
            body,
            headers: {
                "Content-Encoding": "Identity",
                "Content-Language": "en-US",
                "Content-Location": "foo",
            },
        });
        const last = seen.at(-1)!;
        const isDropped = expected === "GET" && body !== undefined;

        expect(response.redirected).toBe(true);
        expect(response.url).toBe("http://a.test/next");
        expect(last.method).toBe(expected);
        expect(last.body).toBe(expected === "POST" ? "my body" : "");
        expect(last.headers["content-language"]).toBe(
            isDropped ? undefined : "en-US",
        );
        expect(last.headers["content-encoding"]).toBe(
            isDropped ? undefined : "Identity",
        );
        expect(last.headers["content-location"]).toBe(
            isDropped ? undefined : "foo",
        );
    });

    const secrets = {
        authorization: "Bearer t",
        cookie: "a=1",
        "x-api-key": "k",
        "content-type": "text/plain",
        "user-agent": "me",
        "accept-language": "en",
        accept: "text/html",
        "accept-encoding": "br",
        "content-encoding": "gzip",
    };

    it("keeps the headers within one origin", async () => {
        handle = once(redirect(307, "/next"));
        await get({ method: "POST", headers: secrets, body: "x" });

        expect(seen[1]!.headers).toMatchObject(secrets);
    });

    it("leaves the Headers of the caller as they were", async () => {
        handle = once(redirect(302, "http://b.test/"));
        const headers = new Headers(secrets);
        await get({ method: "POST", headers, body: "x" });

        expect(Object.fromEntries(headers)).toEqual(secrets);
    });

    it.each([
        ["http://b.test/", 307, "POST"],
        ["https://a.test:80/", 302, "GET"],
    ])(
        "drops the secrets on the way to %s",
        async (location, status, method) => {
            handle = once(
                redirect(
                    status,
                    location.replace("https://a.test:80/", "http://b.test/"),
                ),
            );
            await get({ method: "POST", headers: secrets, body: "x" });
            const { headers } = seen[1]!;

            expect(seen[1]!.method).toBe(method);
            expect(headers).not.toHaveProperty("authorization");
            expect(headers).not.toHaveProperty("cookie");
            expect(headers).not.toHaveProperty("x-api-key");
            expect(headers["user-agent"]).toBe("me");
            expect(headers["accept-language"]).toBe("en");
            expect(headers.accept).toBe("text/html");
            expect(headers["accept-encoding"]).toBe("br");
            expect(headers["content-type"]).toBe(
                method === "POST" ? "text/plain" : undefined,
            );
            expect(headers["content-encoding"]).toBe(
                method === "POST" ? "gzip" : undefined,
            );
        },
    );

    it.each([
        ["http://127.0.0.1/", "private-address"],
        ["//[::ffff:a9fe:a9fe]/", "private-address"],
        ["http://internal.test/", "private-address"],
        ["gopher://a.test/", "scheme"],
        ["http://a.test:22/", "port"],
        ["http://u@b.test/", "credentials"],
        ["http://[", "invalid-url"],
    ])("refuses a redirect to %s", async (location, reason) => {
        handle = redirect(302, location);

        await expect(get()).rejects.toMatchObject({ details: { reason } });
        expect(seen).toHaveLength(1);
    });

    it("stops a loop", async () => {
        handle = redirect(302, "/again");

        await expect(get()).rejects.toMatchObject({
            details: { reason: "too-many-redirects", hostname: "a.test" },
        });
        expect(seen).toHaveLength(6);
    });

    it("refuses every redirect with maximumRedirects 0", async () => {
        handle = redirect(301, "/next");

        await expect(get({ maximumRedirects: 0 })).rejects.toMatchObject({
            details: { reason: "too-many-redirects" },
        });
    });

    it("returns a redirect status without a Location, and a 300 with one", async () => {
        handle = (response) => response.writeHead(302).end("here");
        await expect((await get()).text()).resolves.toBe("here");

        handle = redirect(300, "/next");
        expect((await get()).status).toBe(300);
    });

    it("reads a Location as UTF-8", async () => {
        handle = once((response) => {
            response.writeHead(302, {
                location: Buffer.from("/é").toString("latin1"),
            });
            response.end();
        });
        await get();

        expect(seen[1]!.url).toBe("/%C3%A9");
    });
});

describe("bodies", () => {
    const text = "hello ".repeat(100);

    it.each([
        ["gzip", gzipSync(text)],
        ["x-gzip", gzipSync(text)],
        ["GZIP", gzipSync(text)],
        ["deflate", deflateSync(text)],
        ["deflate", deflateRawSync(text)],
        ["br", brotliCompressSync(text)],
        ["gzip, br", brotliCompressSync(gzipSync(text))],
        ["identity", Buffer.from(text)],
    ])("decodes %s", async (coding, bytes) => {
        handle = send({ "content-encoding": coding }, bytes);
        const response = await get();

        await expect(response.text()).resolves.toBe(text);
        expect(response.headers.get("content-encoding")).toBe(coding);
    });

    it.each([
        ["gzip", gzipSync(text).subarray(0, -8)],
        ["br", brotliCompressSync(text).subarray(0, -1)],
    ])("accepts %s without its end", async (coding, bytes) => {
        handle = send({ "content-encoding": coding }, bytes);

        await expect((await get()).text()).resolves.toMatch(/^he/);
    });

    it("decodes five codings in one response", async () => {
        let bytes: Buffer = Buffer.from(text);
        for (let count = 0; count < 5; count += 1) bytes = gzipSync(bytes);
        handle = send(
            { "content-encoding": "gzip,gzip,gzip,gzip,gzip" },
            bytes,
        );

        await expect((await get()).text()).resolves.toBe(text);
    });

    it("takes 10 MiB and no more by default", async () => {
        const limit = 10 * 1024 * 1024;
        handle = send({}, Buffer.alloc(limit));
        const response = await get();
        expect((await response.arrayBuffer()).byteLength).toBe(limit);

        handle = send({}, Buffer.alloc(limit + 1));
        await expect(get()).rejects.toMatchObject({
            details: { reason: "too-large", maximumSize: limit },
        });
    });

    it.each(["zstd", "compress", "gzip,gzip,gzip,gzip,gzip,gzip"])(
        "refuses the coding %s",
        async (coding) => {
            handle = send({ "content-encoding": coding }, "x");

            await expect(get()).rejects.toMatchObject({
                details: { reason: "unsupported-encoding" },
            });
        },
    );

    it("refuses a corrupt compressed body", async () => {
        handle = send({ "content-encoding": "gzip" }, "not gzip");

        await expect(get()).rejects.toMatchObject({
            details: { reason: "invalid-response" },
        });
    });

    const zeros = Buffer.alloc(1_000_000);
    const emptyGzip = gzipSync("");

    it.each([
        ["a body", {}, zeros],
        ["a chunked body", { "transfer-encoding": "chunked" }, zeros],
        ["a gzip bomb", { "content-encoding": "gzip" }, gzipSync(zeros)],
        [
            "a double gzip bomb",
            { "content-encoding": "gzip, gzip" },
            gzipSync(gzipSync(zeros)),
        ],
        [
            "a large middle stage",
            { "content-encoding": "gzip, gzip" },
            gzipSync(Buffer.concat(Array<Buffer>(2000).fill(emptyGzip))),
        ],
        [
            "endless empty gzip members",
            { "content-encoding": "gzip" },
            Buffer.concat(Array<Buffer>(2000).fill(emptyGzip)),
        ],
    ])("stops %s above maximumSize", async (_, headers, bytes) => {
        handle = send(headers as Record<string, string>, bytes);
        const error = await get({ maximumSize: 10_000 }).catch(
            (thrown: unknown) => thrown,
        );

        expect(ResponseBodyError.is(error)).toBe(true);
        expect(error).toMatchObject({
            details: { reason: "too-large", maximumSize: 10_000 },
        });
    });

    it("accepts a body of exactly maximumSize, and only an empty one at 0", async () => {
        await expect(get({ maximumSize: 2 })).resolves.toBeInstanceOf(Response);
        await expect(get({ maximumSize: Infinity })).resolves.toBeInstanceOf(
            Response,
        );
        await expect(get({ maximumSize: 0 })).rejects.toThrow(
            "larger than 0 bytes",
        );
        handle = send({ "content-encoding": "gzip" }, gzipSync("a"));
        await expect(get({ maximumSize: 0 })).rejects.toThrow(
            "larger than 0 bytes",
        );
        handle = send({ "content-encoding": "gzip" }, "");
        await expect((await get({ maximumSize: 0 })).text()).resolves.toBe("");
    });

    it.each([204, 205, 304])("gives status %i no body", async (status) => {
        handle = (response) => response.writeHead(status).end();

        expect((await get()).body).toBeNull();
    });

    it("does not decode or measure a HEAD response", async () => {
        handle = send(
            { "content-encoding": "zstd", "content-length": "999999999" },
            "",
        );
        const response = await get({ method: "HEAD" });

        expect(response.body).toBeNull();
        expect(response.headers.get("content-length")).toBe("999999999");
    });

    it.each(["999", "101"])("refuses the status %s", async (status) => {
        const raw = createTcpServer((socket) => {
            socket.on("data", () => {
                socket.end(
                    `HTTP/1.1 ${status} Odd\r\ncontent-length: 0\r\n\r\n`,
                );
            });
        });
        const local = await listen(raw as never);
        const error = await fetchThrough(
            { url: "http://a.test/", lookup: fakeLookup, timeout: 2000 },
            () => createConnection({ host: "127.0.0.1", port: local }),
        ).catch((thrown: unknown) => thrown);
        raw.close();

        expect(error).toMatchObject({
            details: { reason: "invalid-response" },
        });
    });

    it("refuses a switch of protocols", async () => {
        const raw = createTcpServer((socket) => {
            socket.on("data", () => {
                socket.write(
                    "HTTP/1.1 101 Switching\r\nconnection: upgrade\r\nupgrade: x\r\n\r\n",
                );
            });
        });
        const local = await listen(raw as never);

        await expect(
            fetchThrough({ url: "http://a.test/", lookup: fakeLookup }, () =>
                createConnection({ host: "127.0.0.1", port: local }),
            ),
        ).rejects.toMatchObject({ details: { reason: "invalid-response" } });
        raw.close();
    });

    it.each([{}, { "content-encoding": "gzip" }])(
        "rejects when the connection is cut, with %o",
        async (headers) => {
            handle = (response) => {
                response.writeHead(200, {
                    ...headers,
                    "content-length": "1000",
                });
                response.write(gzipSync(text).subarray(0, 10));
                setTimeout(() => response.destroy(), 5);
            };

            await expect(get()).rejects.toMatchObject({ code: "ECONNRESET" });
        },
    );
});

describe("time and abort", () => {
    it.each([
        ["no answer", () => undefined],
        [
            "a stalled body",
            (response: ServerResponse) => void response.write("a"),
        ],
    ] as const)("times out on %s", async (_, handler) => {
        handle = handler;

        await expect(get({ timeout: 100 })).rejects.toMatchObject({
            name: "TimeoutError",
        });
    });

    it("times out on a lookup that never answers", async () => {
        await expect(
            get({ lookup: () => undefined, timeout: 50 }),
        ).rejects.toMatchObject({ name: "TimeoutError" });
    });

    it("times out after 30 seconds by default", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        try {
            let outcome: unknown;
            get({ lookup: () => undefined }).catch((error: unknown) => {
                outcome = error;
            });

            await vi.advanceTimersByTimeAsync(29_999);
            expect(outcome).toBeUndefined();
            await vi.advanceTimersByTimeAsync(1);
            expect(outcome).toMatchObject({ name: "TimeoutError" });
        } finally {
            vi.useRealTimers();
        }
    });

    it("passes a network error of Node through, address and all", async () => {
        const closed = createServer();
        const free = await listen(closed);
        await new Promise((resolve) => closed.close(resolve));

        await expect(
            fetchThrough({ url: "http://a.test/", lookup: fakeLookup }, () =>
                createConnection({ host: "127.0.0.1", port: free }),
            ),
        ).rejects.toMatchObject({
            code: "ECONNREFUSED",
            message: `connect ECONNREFUSED 127.0.0.1:${free}`,
        });
    });

    it("has one time limit for all hops", async () => {
        handle = (response) => {
            setTimeout(
                () => response.writeHead(302, { location: "/" }).end(),
                60,
            );
        };

        await expect(
            get({ timeout: 150, maximumRedirects: 20 }),
        ).rejects.toMatchObject({ name: "TimeoutError" });
    });

    it("rejects with the reason of the signal", async () => {
        const reason = new Error("stop");
        const controller = new AbortController();
        handle = () => controller.abort(reason);

        await expect(get({ signal: controller.signal })).rejects.toBe(reason);
        await expect(get({ signal: controller.signal })).rejects.toBe(reason);
    });
});

// A certificate and key for a.test, made for this test and used nowhere else.
const certificate = `-----BEGIN CERTIFICATE-----
MIIBjDCCATKgAwIBAgIUP6oBBsaDFKLQvUwBgluCTgvu+FwwCgYIKoZIzj0EAwIw
ETEPMA0GA1UEAwwGYS50ZXN0MCAXDTI2MTIyNDAxMTM1MVoYDzIxMjYxMTMwMDEx
MzUxWjARMQ8wDQYDVQQDDAZhLnRlc3QwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNC
AAS3iOwLO/lR8B/8JKuEEOq5oZ9eyJbEC2s/b8GzM0vs/MikM3VvZw3z4J4UFvI4
wMEs9RWzuTPUEUQseXzYOPUro2YwZDAdBgNVHQ4EFgQUKnKbrKwWeQoX6xM7yJfu
9UVH0cEwHwYDVR0jBBgwFoAUKnKbrKwWeQoX6xM7yJfu9UVH0cEwDwYDVR0TAQH/
BAUwAwEB/zARBgNVHREECjAIggZhLnRlc3QwCgYIKoZIzj0EAwIDSAAwRQIhAI7U
4Lxl8p9WsSsTwkJwhYAkDw+KqBbxtWL5vKxaK5/cAiAaqcjZaxhjKhvkrv5NHKNh
uqhkeg5Rk15pFl5S+DZdRg==
-----END CERTIFICATE-----`;
const key = `-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg+o9HqSn8Q5yGHc3t
nlw0N911VWT2yPiz6ADuHmbuphehRANCAAS3iOwLO/lR8B/8JKuEEOq5oZ9eyJbE
C2s/b8GzM0vs/MikM3VvZw3z4J4UFvI4wMEs9RWzuTPUEUQseXzYOPUr
-----END PRIVATE KEY-----`;

describe("TLS", () => {
    const names: string[] = [];
    let secure: ReturnType<typeof createTlsServer>;
    let securePort = 0;

    beforeAll(async () => {
        secure = createTlsServer(
            { key, cert: certificate },
            (request, response) => {
                names.push(
                    (request.socket as unknown as { servername: string })
                        .servername,
                );
                response.end("secure");
            },
        );
        securePort = await listen(secure);
    });

    afterAll(() => {
        secure.close();
    });

    const dial =
        (extra: object): ConnectType =>
        (options) =>
            connectTls({
                ...(options as object),
                ...extra,
                lookup: undefined as never,
                host: "127.0.0.1",
                port: securePort,
                path: undefined as never,
            });

    it("names the host to the server and checks its certificate", async () => {
        const response = await fetchThrough(
            { url: "https://a.test/" },
            dial({ ca: certificate }),
        );

        await expect(response.text()).resolves.toBe("secure");
        expect(names).toEqual(["a.test"]);
    });

    it.each([
        [
            "an unknown issuer",
            "https://a.test/",
            {},
            "DEPTH_ZERO_SELF_SIGNED_CERT",
        ],
        [
            "another name",
            "https://b.test/",
            { ca: certificate },
            "ERR_TLS_CERT_ALTNAME_INVALID",
        ],
    ])("refuses %s", async (_, url, extra, code) => {
        await expect(fetchThrough({ url }, dial(extra))).rejects.toMatchObject({
            code,
        });
    });

    it("checks the address of an https host", async () => {
        await expect(
            fetchPublicUrl({
                url: "https://internal.test/",
                lookup: fakeLookup,
            }),
        ).rejects.toMatchObject({ details: { reason: "private-address" } });
    });
});

/**
 * Fetches a name with a private address, from the source files, and prints the
 * reason of the refusal. The hook finds the `.ts` file behind a `.js` import.
 */
const childScript = `
    import { register } from "node:module";
    const hook = 'export async function resolve(name, context, next) {' +
        'try { return await next(name, context); } catch (error) {' +
        'if (!name.startsWith(".")) throw error;' +
        'return next(name.replace(/js$/, "ts"), context); } }';
    register("data:text/javascript," + encodeURIComponent(hook));
    const { fetchPublicUrl } = await import("./src/node.ts");
    const lookup = (host, options, callback) =>
        callback(null, [{ address: "10.0.0.5", family: 4 }]);
    for (const url of ["http://internal.test/", "https://internal.test/"]) {
        await fetchPublicUrl({ url, lookup, timeout: 5000 }).catch((error) =>
            console.log(error.details?.reason ?? error.message));
    }
`;

describe("environment", () => {
    it("never contacts the proxy of NODE_USE_ENV_PROXY", async () => {
        let contacts = 0;
        const proxy = createTcpServer((socket) => {
            contacts += 1;
            socket.destroy();
        });
        const proxyPort = await listen(proxy as never);
        const address = `http://127.0.0.1:${proxyPort}`;
        const args = [
            "--experimental-strip-types",
            "--input-type=module",
            "--eval",
            childScript,
        ];
        const output = await new Promise<string>((resolve) => {
            const child = spawn(process.execPath, args, {
                cwd: fileURLToPath(new URL("../..", import.meta.url)),
                env: {
                    ...process.env,
                    NODE_USE_ENV_PROXY: "1",
                    HTTP_PROXY: address,
                    http_proxy: address,
                    HTTPS_PROXY: address,
                    https_proxy: address,
                    NO_PROXY: "",
                    no_proxy: "",
                },
            });
            let text = "";
            child.stdout.on("data", (chunk) => (text += String(chunk)));
            child.on("close", () => resolve(text));
        });
        proxy.close();

        expect(output.trim()).toBe("private-address\nprivate-address");
        expect(contacts).toBe(0);
    });
});
