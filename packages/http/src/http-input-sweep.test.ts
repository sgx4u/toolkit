import { describe, expect, it } from "vitest";
import * as httpTopic from "./topics/http.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    getSecurityHeaders: {
        contentSecurityPolicy: "default-src 'self'",
        httpsMaximumAge: 60,
        permissions: { camera: ["self"] },
    },
    isCrossSiteRequest: {
        method: "POST",
        headers: { origin: "https://example.com" },
        allowedOrigins: ["https://example.com"],
    },
    HttpError: { status: 404, statusText: "Not Found", headers: {} },
    formatCacheControl: { maxAge: 60 },
    formatContentDisposition: { filename: "a.txt", type: "inline" },
    formatContentSecurityPolicy: { defaultSrc: ["self"] },
    formatLinkHeader: [{ url: "https://example.com", rel: "next" }],
    formatSetCookieHeader: {
        name: "a",
        value: "1",
        maxAge: 1,
        domain: "example.com",
        path: "/",
    },
    getCacheLifetime: {
        headers: {
            "cache-control": "max-age=1",
            expires: "Thu, 26 Nov 2026 22:00:00 GMT",
            age: "1",
        },
        isShared: true,
        now: 0,
    },
    getClientIpAddress: {
        headers: { "x-forwarded-for": "1.1.1.1" },
        trustedProxyCount: 1,
    },
    getCorsHeaders: {
        origin: "https://example.com",
        allowedOrigins: ["https://example.com"],
        allowedMethods: ["GET"],
        maximumAge: 1,
    },
    getExtension: "text/html",
    getMimeCategory: "text/html",
    getMimeType: "a.html",
    getProxyHeaders: {
        headers: { connection: "x-hop", "content-type": "text/plain" },
        type: "request",
    },
    getRateLimitReset: { headers: { "retry-after": "1" }, now: 0 },
    getRetryAfter: "120",
    getStatusText: 404,
    headersToObject: [["a", "1"]],
    isFreshRequest: { headers: { "if-none-match": '"1"' }, etag: '"1"' },
    isHttpError: "x",
    isIdempotentMethod: "GET",
    isJsonMimeType: "application/json",
    isNetworkError: "x",
    isRetryableStatus: 429,
    isTextMimeType: "text/html",
    negotiateContentType: { header: "text/html", supported: ["text/html"] },
    negotiateLanguage: { header: "en", supported: ["en"] },
    parseAcceptHeader: "text/html",
    parseAcceptLanguage: "en",
    parseAuthorizationHeader: "Bearer a",
    parseCacheControl: "max-age=1",
    parseContentDisposition: "attachment; filename=a",
    parseContentType: "text/html",
    parseCookieHeader: "a=1",
    parseForwardedHeader: "for=1.1.1.1",
    parseLinkHeader: '<https://example.com>; rel="next"',
    parseProblemDetails: '{"status":404}',
    parseRangeHeader: {
        header: "bytes=0-1",
        size: 10,
        ifRange: '"1"',
        etag: '"1"',
    },
    parseSetCookieHeader: "a=1",
    parseUserAgent: "curl/8",
    parseWwwAuthenticateHeader: 'Basic realm="a"',
    toProblemDetails: "x",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    // Names that every plain object inherits, alone and as a header name.
    ...["constructor", "__proto__", "toString"].flatMap((name) => [
        name,
        `${name}=1`,
        `text/html;${name}=1`,
        `*/*;${name}=1`,
        `<a>;${name}=1`,
    ]),
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
const awkwardLocale = "en_US";

const functionNames = Object.entries(httpTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = readCall(name);

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                call(argument);
            }
        },
    );
});

/** The export as a function, with `new` for the error class. */
function readCall(name: string): (argument: unknown) => unknown {
    if (name === "HttpError") {
        return (argument) =>
            new httpTopic.HttpError(argument as { status: number });
    }

    return (
        httpTopic as unknown as Record<string, (argument: unknown) => unknown>
    )[name]!;
}

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
        // Every name of a policy is a directive, which holds a list.
        if (name !== "formatContentSecurityPolicy") {
            variants.push({ ...ordinary, locale: awkwardLocale });
        }
    }
    if (Array.isArray(ordinary)) variants.push([]);
    if (typeof ordinary === "string") {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    // A list of links or pairs does not take a text in its place.
    if (Array.isArray(ordinary) && typeof ordinary[0] === "string") {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "locale") return [awkwardLocale, "", "en_US"];
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];
    if (field === "headers") {
        return ["constructor", "__proto__", "toString"].map((name) =>
            Object.fromEntries([[name, "1"]]),
        );
    }

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
