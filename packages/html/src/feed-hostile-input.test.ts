import { describe, expect, it } from "vitest";
import {
    formatAtomFeed,
    formatJsonFeed,
    formatRssFeed,
    parseFeed,
} from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 repeats, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 10_000;
const count = 100_000;

const wrap = (channel: string): string =>
    `<rss><channel>${channel}</channel></rss>`;

const attributes = Array.from(
    { length: count },
    (_, i) => ` xmlns:n${String(i)}="urn:${String(i)}"`,
).join("");

/** Repeated pieces, each as a whole text and inside an element. */
const pieces = [
    "&",
    "&a",
    "&amp;",
    "&#",
    "<",
    "<a ",
    '<a b="',
    "<![CDATA[",
    "<!--",
    "<?",
    "<!DOCTYPE ",
    '"',
    " ",
    "(",
    "@",
];

const texts: [string, string][] = [
    ...pieces.flatMap((piece): [string, string][] => [
        [`${piece} alone`, `<rss>${piece.repeat(count)}`],
        [`${piece} in a title`, wrap(`<title>${piece.repeat(count)}</title>`)],
    ]),
    ["items", wrap("<item/>".repeat(count))],
    ["xmlns on one element", `<rss${attributes}><channel/></rss>`],
    [
        "xmlns on siblings",
        `<rss${attributes}><channel>${'<a xmlns:z="urn:z"/>'.repeat(count)}</channel></rss>`,
    ],
    [
        "enclosures",
        wrap(
            `<item>${'<enclosure url="https://a.com/1"/>'.repeat(count)}</item>`,
        ),
    ],
    [
        "an author of @",
        wrap(`<item><author>${"a@".repeat(count)}</author></item>`),
    ],
    [
        "an author of (",
        wrap(`<item><author>${"(".repeat(count)})</author></item>`),
    ],
    [
        "a date of spaces",
        wrap(`<item><pubDate>1${" ".repeat(count)}x</pubDate></item>`),
    ],
    [
        "HTML in a description",
        wrap(`<description>${"&lt;a&gt;".repeat(count)}</description>`),
    ],
    [
        "a long base",
        wrap(
            `<link>https://a.com/${"a".repeat(count)}</link>${"<item><link>b</link></item>".repeat(10_000)}`,
        ),
    ],
    ["html prolog", "<!---->".repeat(count)],
    [
        "JSON items",
        `{"version":"https://jsonfeed.org/version/1","items":[${'{"id":1},'.repeat(count)}{}]}`,
    ],
];

describe("hostile input", () => {
    it.each(texts)("reads or refuses %s in time", (_name, text) => {
        const started = performance.now();

        expect(() => parseFeed(text)).not.toThrow();
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("writes a large feed in time", () => {
        const feed = {
            title: "<".repeat(count),
            url: "https://a.com/",
            items: Array.from({ length: 20_000 }, (_, i) => ({
                id: `urn:${String(i)}`,
                updatedAt: new Date(i),
                summary: "\n&".repeat(20),
            })),
        };
        const started = performance.now();

        formatRssFeed(feed);
        formatAtomFeed(feed);
        formatJsonFeed(feed);
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
