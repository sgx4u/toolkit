import { describe, expect, it } from "vitest";
import * as htmlTopic from "./topics/html.topic.js";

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
    joinClassNames: "a b",
    addHtmlHeadingIds: "<h1>Hello</h1>",
    extractHtmlTables: "<table><tr><td>Hello</td></tr></table>",
    extractHtmlLinks: '<a href="/a">Hello</a>',
    extractMainHtml: "<main><p>Hello</p></main>",
    replaceHtmlUrls: {
        html: '<a href="/a">Hello</a>',
        replace: () => "/b",
    },
    escapeHtml: "Hello",
    getUrlScheme: "https://a.com",
    escapeHtmlEntities: "Hello",
    parseHtml: "<p>Hello</p>",
    extractHtmlMetadata: "<title>Hello</title>",
    findHtmlElements: { nodes: [], selector: "p" },
    linkifyText: "Hello",
    sanitizeHtml: "<p>Hello</p>",
    stringifyHtml: [],
    truncateHtml: { html: "<p>Hello</p>", maximumLength: 3 },
    stripHtml: {
        html: '<a href="/a">Hello</a>',
        includeLinks: true,
        baseUrl: "https://a.com",
    },
    unescapeHtml: "Hello",
    unescapeHtmlEntities: "Hello",
    highlightHtml: { html: "<p>Hello</p>", query: "ell" },
    extractJsonLd: '<script type="application/ld+json">{}</script>',
    linkifyHtml: "<p>Hello</p>",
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

const functionNames = Object.entries(htmlTopic)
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
                htmlTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    // A tree holds nodes, so its awkward values are awkward texts in a node.
    if (name === "stringifyHtml") {
        return [
            ordinary,
            [],
            ...awkwardTexts.map((text) => [{ type: "text", text }]),
        ].map((variant) => freezeDeep(variant));
    }
    // `stripHtml` also takes the bare text, which its ordinary argument is not.
    const variants =
        typeof ordinary === "string" || name === "stripHtml"
            ? [ordinary, ...awkwardTexts]
            : [ordinary];
    if (typeof ordinary === "object") {
        for (const [field, value] of Object.entries(ordinary as object)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of the value of one field, by its kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardTexts;

    return typeof value === "number" ? awkwardNumbers : [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
