import { describe, expect, it } from "vitest";
import * as httpTopic from "./topics/http.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "a b, ".repeat(20_000),
    `a x=1,${"y=1,".repeat(25_000)}`,
    `a x="${"\\a".repeat(50_000)}`,
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "1".repeat(hostileLength),
    "a=0;w=1,".repeat(Math.floor(hostileLength / 8)),
    '"\\'.repeat(hostileLength / 2),
    `a/b;${"x=1;".repeat(25_000)}`,
    "a/b,".repeat(25_000),
    "en-GB,".repeat(16_000),
    "iPhone ".repeat(14_000),
    `text/html;q=${"0".repeat(hostileLength)}`,
    "bytes=" + "0-1,".repeat(25_000),
    "aa;q=0,".repeat(7000) + "bb,".repeat(17_000),
    `${"aa;q=0,".repeat(7000)}en;q=0,fr;q=0,de;q=0,${"*,".repeat(25_000)}`,
];

const functionNames = Object.entries(httpTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call =
                name === "HttpError"
                    ? (argument: unknown) =>
                          new httpTopic.HttpError(
                              argument as { status: number },
                          )
                    : (
                          httpTopic as unknown as Record<
                              string,
                              (argument: unknown) => unknown
                          >
                      )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                expect(() => call(argumentFor(name, text))).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    const headers = {
        "retry-after": text,
        "x-ratelimit-reset-requests": text,
        "anthropic-ratelimit-tokens-reset": text,
        ratelimit: text,
        "if-none-match": text,
        "cache-control": text,
        "x-forwarded-for": text,
        forwarded: text,
    };
    const byName: Record<string, unknown> = {
        HttpError: { status: 500, message: text, headers: { a: text } },
        formatCacheControl: {},
        formatContentDisposition: { filename: text },
        formatContentSecurityPolicy: { imgSrc: [text], [text]: true },
        formatLinkHeader: [{ url: text, rel: text, parameters: { a: text } }],
        formatSetCookieHeader: {
            name: text,
            value: text,
            domain: text,
            path: text,
        },
        getCacheLifetime: {
            headers: {
                "cache-control": text,
                vary: text,
                expires: text,
                date: text,
                age: text,
            },
            isShared: true,
        },
        getClientIpAddress: { headers, trustedProxyCount: 1 },
        getCorsHeaders: { origin: text, allowedOrigins: [text] },
        getSecurityHeaders: {
            contentSecurityPolicy: text,
            permissions: { camera: [text] },
        },
        isCrossSiteRequest: {
            method: "POST",
            headers: { origin: text, host: text },
            allowedOrigins: [text],
        },
        getProxyHeaders: {
            headers: [
                ["connection", text],
                [text, text],
            ],
            type: "response",
        },
        getRateLimitReset: { headers },
        headersToObject: [[text, text]],
        isFreshRequest: { headers, etag: text },
        isNetworkError: new TypeError(text),
        isRetryableStatus: text.length,
        getStatusText: text.length,
        negotiateContentType: { header: text, supported: ["a/b"] },
        negotiateLanguage: { header: text, supported: ["en", "fr", "de"] },
        parseRangeHeader: {
            header: text,
            size: 1000,
            ifRange: `"${text}"`,
            etag: `"${text}"`,
        },
        toProblemDetails: new httpTopic.HttpError({
            status: 400,
            details: text,
        }),
    };

    return Object.hasOwn(byName, name) ? byName[name] : text;
}
