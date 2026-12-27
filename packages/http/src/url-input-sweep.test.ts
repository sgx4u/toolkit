import { describe, expect, it } from "vitest";
import * as urlTopic from "./topics/url.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return, or throw
 * a `RangeError` for an argument with no right answer. Every argument is
 * frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createCursorPage: { items: ["a", "b"], pageSize: 1, getCursor: String },
    parseCursor: "a",
    parseVideoUrl: "https://youtu.be/dQw4w9WgXcQ",
    buildUrl: { base: "https://a.com", path: "users", query: { a: "1" } },
    createShareLink: {
        provider: "whatsapp",
        url: "https://example.com/a",
        text: "Hi",
    },
    formatDataUrl: { data: "Hello", encoding: "percent" },
    formatMailtoUrl: { to: "a@b.com", subject: "Hi", body: "Hello" },
    formatPathPattern: { pattern: "/a", parameters: {} },
    formatQueryString: { query: { a: "1", b: [1, 2] } },
    formatUrlForDisplay: {
        url: "https://www.example.com/a",
        maximumLength: 10,
    },
    getPathSegments: "https://example.com/a",
    getRegistrableDomain: {
        url: "https://shop.example.co.uk/a",
        ignorePrivateSuffixes: true,
    },
    isExternalUrl: { url: "/a", origin: "https://example.com" },
    isSafeUrlScheme: "https://example.com",
    joinUrl: ["https://a.com", "b"],
    matchPathPattern: { pattern: "/a/:id", path: "/a/1" },
    matchesUrlPattern: { url: "https://a.com", patterns: ["https://a.com"] },
    normalizeUrl: "https://example.com/a?b=1",
    parseDataUrl: "data:,a",
    parseQueryString: {
        text: "a[b]=1&c=2",
        nested: "bracket",
        maximumDepth: 5,
        maximumKeys: 10,
    },
    removeTrackingParameters: "/a?utm_source=1",
    sanitizeUrl: "https://example.com",
    setQueryParameters: { url: "/a", parameters: { b: "1" } },
    withProtocol: "example.com",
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
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(urlTopic)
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
            const call = (
                urlTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                try {
                    call(argument);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }
    if (typeof ordinary === "string") {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    if (Array.isArray(ordinary)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the value's kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
