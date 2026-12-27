import { describe, expect, it } from "vitest";
import { getProxyHeaders } from "./get-proxy-headers.js";

const connectionHeaders = {
    Connection: "keep-alive, X-Hop",
    "X-Hop": "1",
    "Keep-Alive": "timeout=5",
    "Proxy-Connection": "keep-alive",
    "Proxy-Authenticate": "Basic",
    "Proxy-Authorization": "Basic YTpi",
    TE: "trailers",
    Trailer: "Expires",
    "Transfer-Encoding": "chunked",
    Upgrade: "h2c",
};

describe("getProxyHeaders", () => {
    it.each(["request", "response"] as const)(
        "drops the headers of the connection from a %s",
        (type) => {
            const headers = getProxyHeaders({
                headers: { ...connectionHeaders, "X-Kept": "2" },
                type,
            });

            expect([...headers]).toEqual([["x-kept", "2"]]);
        },
    );

    it("drops the names of every Connection value, in any case", () => {
        const headers = getProxyHeaders({
            headers: [
                ["connection", " X-ONE ,"],
                ["Connection", "close, x-two"],
                ["x-one", "1"],
                ["X-Two", "2"],
                ["x-three", "3"],
            ],
            type: "response",
        });

        expect([...headers]).toEqual([["x-three", "3"]]);
    });

    it("drops what names the server or asks for a coding in a request", () => {
        const headers = getProxyHeaders({
            headers: {
                host: "a.example",
                "accept-encoding": "br, zstd",
                expect: "100-continue",
                authorization: "Bearer a",
                cookie: "a=1",
                "content-length": "3",
                "content-encoding": "gzip",
                accept: undefined,
            },
            type: "request",
        });

        expect(Object.fromEntries(headers)).toEqual({
            authorization: "Bearer a",
            cookie: "a=1",
            "content-length": "3",
            "content-encoding": "gzip",
        });
    });

    it("drops the coding and the length of a decompressed response", () => {
        const headers = getProxyHeaders({
            headers: new Headers({
                "Content-Encoding": "gzip",
                "Content-Length": "29",
                "Content-Type": "text/plain",
            }),
            type: "response",
        });

        expect([...headers]).toEqual([["content-type", "text/plain"]]);
    });

    it("keeps the length of a response with no coding", () => {
        const headers = getProxyHeaders({
            headers: { "content-length": "29" },
            type: "response",
        });

        expect(headers.get("content-length")).toBe("29");
    });

    it("keeps repeated Set-Cookie values apart", () => {
        const source = new Headers([
            ["set-cookie", "a=1"],
            ["set-cookie", "b=2"],
        ]);

        for (const headers of [source, { "set-cookie": ["a=1", "b=2"] }]) {
            expect(
                getProxyHeaders({
                    headers,
                    type: "response",
                }).getSetCookie(),
            ).toEqual(["a=1", "b=2"]);
        }
    });

    it("skips a name or a value that Headers refuses", () => {
        const headers = getProxyHeaders({
            headers: {
                ":authority": "a.example",
                "bad name": "1",
                "x-break": "a\r\nb",
                "x-wide": "€",
                "x-list": ["1", "a\u0000", "2"],
            },
            type: "request",
        });

        expect([...headers]).toEqual([["x-list", "1, 2"]]);
    });

    it("leaves its input as it was", () => {
        const source = new Headers({ host: "a.example" });
        getProxyHeaders({ headers: source, type: "request" });

        expect(source.get("host")).toBe("a.example");
    });
});
