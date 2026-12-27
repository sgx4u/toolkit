import { describe, expect, it } from "vitest";
import { isNetworkError } from "./is-network-error.js";

/** An error such as a runtime throws. */
function failure(message: string, extra: object = {}): Error {
    return Object.assign(new TypeError(message), extra);
}

/** An error such as Deno throws, which puts the detail in `cause`. */
function denoFailure(detail: string): Error {
    return failure("fetch failed", { cause: new Error(detail) });
}

/** An error such as Bun throws, named by its `code`. */
function bunFailure(code: string, message: string): Error {
    return Object.assign(new Error(message), { code });
}

/** What each runtime's source throws for a connection that failed or broke. */
const runtimeErrors: [string, Error][] = [
    ["Chrome", failure("Failed to fetch")],
    ["Chrome", failure("Failed to fetch (api.example.com)")],
    ["Chrome, the body", failure("network error")],
    ["Firefox", failure("NetworkError when attempting to fetch resource.")],
    ["Firefox, the body", failure("Error in input stream")],
    [
        "Firefox, the body",
        failure(
            "Content-Length header of network response exceeds response Body.",
        ),
    ],
    ["Safari", failure("Load failed")],
    ["Safari", failure("Load failed (api.example.com)")],
    ["Safari", failure("The network connection was lost.")],
    ["Safari", failure("The Internet connection appears to be offline.")],
    [
        "Safari",
        failure("A server with the specified hostname could not be found."),
    ],
    ["Safari", failure("Could not connect to the server.")],
    ["Safari", failure("The request timed out.")],
    ["React Native, Android and iOS", failure("Network request failed")],
    ["React Native, Android and iOS", failure("Network request timed out")],
    ["Cloudflare Workers", new Error("Network connection lost.")],
    ["Node", failure("fetch failed", { cause: { code: "ENOTFOUND" } })],
    [
        "Node",
        failure("fetch failed", {
            cause: { errors: [{ code: "ECONNREFUSED" }] },
        }),
    ],
    [
        "Node",
        failure("fetch failed", {
            cause: { code: "UND_ERR_CONNECT_TIMEOUT" },
        }),
    ],
    [
        "Node, the body",
        failure("terminated", { cause: { code: "UND_ERR_SOCKET" } }),
    ],
    [
        "Deno, refused",
        denoFailure(
            "error sending request for url (http://localhost:1/): client error (Connect): tcp connect error: Connection refused (os error 111)",
        ),
    ],
    [
        "Deno, from a local address",
        denoFailure(
            "error sending request from 10.0.0.2:5000 for http://example.com/ (10.0.0.3:80): client error (SendRequest): connection closed before message completed",
        ),
    ],
    ["Deno, reset", denoFailure("Connection reset by peer (os error 104)")],
    [
        "Deno, HTTP/2",
        denoFailure(
            "stream error received: refused stream before processing any application logic",
        ),
    ],
    [
        "Deno, TLS",
        denoFailure(
            "peer closed connection without sending TLS close_notify: https://docs.rs/rustls/latest/rustls/manual/_03_howto/index.html#unexpected-eof",
        ),
    ],
    [
        "Deno, older",
        failure(
            "error sending request for url (http://localhost:1/): client error (Connect)",
        ),
    ],
    ["Deno, the body", failure("error reading a body from connection")],
    [
        "Bun",
        bunFailure(
            "ECONNREFUSED",
            "ECONNREFUSED: Unable to connect. Is the computer able to access the url?",
        ),
    ],
    [
        "Bun",
        bunFailure(
            "ECONNRESET",
            "ECONNRESET: The socket connection was closed unexpectedly.",
        ),
    ],
    ["Bun", bunFailure("ENOTFOUND", "getaddrinfo ENOTFOUND api.example.com")],
    [
        "Bun",
        bunFailure(
            "FailedToOpenSocket",
            "FailedToOpenSocket: Was there a typo in the url or port?",
        ),
    ],
    ["Bun, older", bunFailure("ConnectionRefused", "Unable to connect.")],
    ["Bun, older", bunFailure("ConnectionClosed", "The socket was closed.")],
    ["Node's other calls", bunFailure("ECONNRESET", "socket hang up")],
];

describe("isNetworkError", () => {
    it.each(runtimeErrors)("knows the error of %s: %o", (_, error) => {
        expect(isNetworkError(error)).toBe(true);
    });

    it.each([
        "invalid peer certificate: UnknownIssuer",
        "error sending request for url (https://expired.example/): client error (Connect): invalid peer certificate: Expired",
        "error from the body stream of the caller",
    ])("gives false for the Deno detail %s", (detail) => {
        expect(isNetworkError(denoFailure(detail))).toBe(false);
    });

    it.each([
        undefined,
        null,
        "Failed to fetch",
        new Error("Failed to fetch"),
        failure("Failed to fetch dynamically imported module: /a.js"),
        failure("Failed to parse URL from x"),
        failure("fetch failed", { cause: new Error("unknown scheme") }),
        failure("fetch failed", { cause: { code: "CERT_HAS_EXPIRED" } }),
        failure("terminated"),
        new DOMException("aborted", "AbortError"),
        new DOMException("timed out", "TimeoutError"),
        failure("fetch failed", { cause: new Error("bad port") }),
        failure("fetch failed", { cause: null }),
        new Error("Network request timed out"),
    ])("gives false for %o", (error) => {
        expect(isNetworkError(error)).toBe(false);
    });

    it("knows the error of a name that does not resolve here", async () => {
        const error = await fetch("http://nonexistent.invalid/").catch(
            (reason: unknown) => reason,
        );

        expect(isNetworkError(error)).toBe(true);
    });

    it("gives false for a bad certificate that Deno names", () => {
        const message =
            "error sending request for url (https://expired.example/): client error (Connect): invalid peer certificate: Expired";

        expect(isNetworkError(new TypeError(message))).toBe(false);
    });

    it.each([
        "network error",
        "Error in input stream",
        "Content-Length header of network response exceeds response Body.",
    ])("knows a connection that broke during the body: %s", (message) => {
        expect(isNetworkError(new TypeError(message))).toBe(true);
        expect(isNetworkError(new Error(message))).toBe(false);
    });
});
