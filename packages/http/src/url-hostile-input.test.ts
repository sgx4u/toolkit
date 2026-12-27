import { describe, expect, it } from "vitest";
import * as urlTopic from "./topics/url.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "/".repeat(hostileLength),
    "\\".repeat(hostileLength),
    " ".repeat(hostileLength) + "a",
    "a" + "\u0001".repeat(hostileLength) + "a",
    "?" + "a=1&".repeat(hostileLength / 4),
    "a" + "[b]".repeat(hostileLength / 3) + "=1",
    "a" + "[".repeat(hostileLength) + "]",
    "%".repeat(hostileLength),
    "%C3%A9".repeat(hostileLength / 6),
    "../".repeat(hostileLength / 3),
    "a/".repeat(hostileLength / 2),
    "*".repeat(hostileLength),
    ":".repeat(hostileLength),
    "https://" + "a.".repeat(hostileLength / 2),
    "https://a.com/" + "?&".repeat(hostileLength / 2),
    "data:" + ";".repeat(hostileLength) + ",a",
    "data:;base64," + "A".repeat(hostileLength),
    "https://xn--" + "a".repeat(hostileLength),
    "https://" + "xn--bcher-kva.".repeat(hostileLength / 14),
];

/** Each export called with one hostile text in the place a caller puts it. */
const calls: Record<string, (text: string) => unknown> = {
    createCursorPage: (text) =>
        urlTopic.createCursorPage({
            items: [text, text],
            pageSize: 1,
            getCursor: String,
        }),
    parseCursor: (text) => urlTopic.parseCursor(text),
    parseVideoUrl: (text) =>
        urlTopic.parseVideoUrl(`https://vimeo.com/1#t=${text}`),
    buildUrl: (text) =>
        urlTopic.buildUrl({ base: text, path: text, hash: text }),
    createShareLink: (text) =>
        urlTopic.createShareLink({
            provider: "whatsapp",
            url: `https://a.com/${text}`,
            text,
        }),
    formatDataUrl: (text) =>
        urlTopic.formatDataUrl({ data: text, encoding: "percent" }),
    formatMailtoUrl: (text) =>
        urlTopic.formatMailtoUrl({ to: text, subject: text, body: text }),
    formatPathPattern: (text) =>
        urlTopic.formatPathPattern({
            pattern: "/*",
            parameters: { "*": text },
        }),
    formatQueryString: (text) =>
        urlTopic.formatQueryString({ query: { [text]: text } }),
    formatUrlForDisplay: (text) =>
        urlTopic.formatUrlForDisplay({ url: text, maximumLength: 20 }),
    getPathSegments: (text) => urlTopic.getPathSegments(text),
    getRegistrableDomain: (text) => urlTopic.getRegistrableDomain(text),
    isExternalUrl: (text) =>
        urlTopic.isExternalUrl({ url: text, origin: "https://a.com" }),
    isSafeUrlScheme: (text) => urlTopic.isSafeUrlScheme(text),
    joinUrl: (text) => urlTopic.joinUrl([text, text]),
    matchPathPattern: (text) =>
        urlTopic.matchPathPattern({ pattern: "/:a?/:b?/*", path: text }),
    matchesUrlPattern: (text) =>
        urlTopic.matchesUrlPattern({
            url: text,
            patterns: ["https://a.com/**/a/**/b*c"],
        }),
    normalizeUrl: (text) =>
        urlTopic.normalizeUrl({ url: text, trailingSlash: "remove" }),
    parseDataUrl: (text) => urlTopic.parseDataUrl(text),
    parseQueryString: (text) =>
        urlTopic.parseQueryString({
            text,
            nested: "bracket",
            arrayFormat: "comma",
            maximumKeys: Infinity,
            maximumDepth: Infinity,
        }),
    removeTrackingParameters: (text) => urlTopic.removeTrackingParameters(text),
    sanitizeUrl: (text) => urlTopic.sanitizeUrl(text),
    setQueryParameters: (text) =>
        urlTopic.setQueryParameters({ url: text, parameters: { a: "1" } }),
    withProtocol: (text) => urlTopic.withProtocol(text),
};

const functionNames = Object.entries(urlTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it("has a call for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            for (const text of hostileTexts) {
                const started = performance.now();
                try {
                    calls[name]!(text);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                }
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});
