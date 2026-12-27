import { describe, expect, it } from "vitest";
import * as crawlTopic from "./topics/crawl.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return or throw a
 * `RangeError`, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `calls`; the first test fails until it has
 * one.
 */

const awkwardTexts = [
    "",
    " ",
    "*",
    "/",
    "//",
    "?",
    "#",
    "%",
    "%zz",
    "$",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "constructor",
    "<urlset>",
    "<urlset><url><loc>https://a.com/__proto__</loc></url></urlset>",
    "User-agent: __proto__\nDisallow: /",
    "https://[",
    "https://a.com/",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];

const awkwardNumbers = [0, -0, -1, 0.5, 2, 1e308, Number.NaN, Infinity];

const robotsTxt = crawlTopic.parseRobotsTxt("User-agent: *\nDisallow: /a");

const url = "https://a.com/";

/** The arguments each export is called with, keyed by its name. */
const calls: Record<string, unknown[]> = {
    formatRobotsTxt: [
        { groups: [] },
        ...awkwardTexts.flatMap((text) => [
            { groups: [{ userAgents: [text], rules: [] }] },
            {
                groups: [
                    {
                        userAgents: ["*"],
                        rules: [{ type: "allow", path: text }],
                    },
                ],
            },
            { groups: [], sitemaps: [text] },
        ]),
        ...awkwardNumbers.map((crawlDelay) => ({
            groups: [{ userAgents: ["*"], rules: [], crawlDelay }],
        })),
    ],
    formatSitemap: listCalls(),
    formatSitemapIndex: listCalls(),
    getRobotsTxtGroup: awkwardTexts.map((userAgent) => ({
        robotsTxt,
        userAgent,
    })),
    isAllowedByRobotsTxt: awkwardTexts.flatMap((text) => [
        { robotsTxt, url: text, userAgent: "a" },
        { robotsTxt, url, userAgent: text },
        { robotsTxt: crawlTopic.parseRobotsTxt(text), url, userAgent: "a" },
    ]),
    parseRobotsTxt: awkwardTexts,
    parseSitemap: awkwardTexts,
    splitSitemapUrls: listCalls(),
};

/** Lists of entries with an awkward value in each field. */
function listCalls(): unknown[] {
    return [
        [],
        ...awkwardTexts.flatMap((text) => [
            [{ url: text }],
            [{ url, lastModified: text }],
            [{ url, images: [text] }],
            [{ url, alternates: [{ language: text, url }] }],
        ]),
        ...awkwardNumbers.map((priority) => [{ url, priority }]),
        [{ url, lastModified: new Date(Number.NaN) }],
    ];
}

/** Freezes a value and everything in it. */
function freeze(value: unknown): void {
    if (value === null || typeof value !== "object") return;
    Object.values(value).forEach(freeze);
    Object.freeze(value);
}

const functions = crawlTopic as unknown as Record<
    string,
    (argument: unknown) => unknown
>;

describe("input sweep", () => {
    it("has arguments for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(
            Object.keys(crawlTopic).sort(),
        );
    });

    it.each(Object.keys(calls))("%s returns or throws a RangeError", (name) => {
        for (const argument of calls[name]!) {
            freeze(argument);
            try {
                functions[name]!(argument);
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
            }
        }
    });
});
