import { describe, expect, it } from "vitest";
import { formatAtomFeed } from "./format-atom-feed.js";
import { parseFeed } from "../parse-feed/parse-feed.js";
import type { FeedType } from "../types/feed.type.js";

const full: FeedType = {
    id: "urn:x",
    title: "T & <b>",
    url: "https://a.com/",
    feedUrl: "https://a.com/atom",
    nextUrl: "https://a.com/atom?2",
    hubUrls: ["https://hub.com/"],
    description: "d <x> &amp; e",
    language: "en-IN",
    copyright: "c",
    generator: "g",
    image: "https://a.com/i.png",
    icon: "https://a.com/ic.png",
    updatedAt: new Date("2026-01-02T03:04:05Z"),
    authors: [{ name: "N", email: "n@a.com", url: "https://a.com/n" }],
    categories: ["x"],
    items: [
        {
            id: "urn:1",
            url: "https://a.com/1",
            commentsUrl: "https://a.com/1#c",
            title: "One",
            summary: "sum\nline",
            contentHtml: "<p>x &amp; y</p>",
            image: "https://a.com/1.png",
            language: "fr",
            publishedAt: new Date("2026-01-01T00:00:00Z"),
            updatedAt: new Date("2026-01-01T10:00:00.500Z"),
            authors: [{ name: "M" }],
            categories: ["c"],
            attachments: [
                {
                    url: "https://a.com/1.mp3",
                    mimeType: "audio/mpeg",
                    title: "Audio",
                    sizeInBytes: 10,
                },
            ],
        },
        {
            id: "urn:2",
            title: "Two",
            contentText: "a\n<b>",
            updatedAt: new Date("2026-01-01T00:00:00Z"),
        },
    ],
};

describe("formatAtomFeed", () => {
    it("writes the smallest feed", () => {
        expect(
            formatAtomFeed({
                title: "A",
                id: "urn:a",
                updatedAt: new Date(0),
                items: [],
            }),
        ).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>urn:a</id>
  <title>A</title>
  <updated>1970-01-01T00:00:00Z</updated>
</feed>`);
    });

    it("writes what parseFeed reads back equal", () => {
        expect(parseFeed(formatAtomFeed(full))).toEqual({
            success: true,
            format: "atom",
            feed: full,
        });
    });

    it("fills what Atom requires", () => {
        const text = formatAtomFeed({
            title: "A",
            url: "https://a.com/",
            items: [
                { url: "https://a.com/1", publishedAt: new Date(2000) },
                { id: "urn:2", updatedAt: new Date(1000), authors: [{}] },
                {
                    id: "urn:3",
                    updatedAt: new Date(0),
                    authors: [{ email: "e@a.com" }],
                },
            ],
        });

        expect(text).toContain("<id>https://a.com/</id>");
        expect(text).toContain("<updated>1970-01-01T00:00:02Z</updated>");
        expect(text).toContain("<author>\n    <name>A</name>\n  </author>");
        expect(text).toContain("<name>e@a.com</name>");
        expect(text).toContain("<title/>");
        expect(text).toContain("<content/>");
        expect(text.match(/<content/g)).toHaveLength(2);
    });

    it("encodes the spaces of addresses, and of an id taken from one", () => {
        const text = formatAtomFeed({
            title: "A",
            url: "https://a.com/my show",
            items: [
                {
                    url: "https://a.com/my page",
                    updatedAt: new Date(0),
                    attachments: [{ url: "https://a.com/My Episode.mp3" }],
                },
            ],
        });

        expect(text).toContain("<id>https://a.com/my%20show</id>");
        expect(text).toContain("<id>https://a.com/my%20page</id>");
        expect(text).toContain('href="https://a.com/my%20page"');
        expect(text).toContain('href="https://a.com/My%20Episode.mp3"');
    });

    const dated = { updatedAt: new Date(0) };

    it.each<[string, Partial<FeedType>]>([
        [
            "id must be given when feedUrl and url are not, received undefined",
            { id: "" },
        ],
        [
            'id must be an absolute IRI, such as a URL or "urn:uuid:…", received "1"',
            { id: "1" },
        ],
        [
            "updatedAt must be given when no item has a date, received undefined",
            { updatedAt: undefined as never },
        ],
        [
            "items[0].id must be given when url is not, received undefined",
            { items: [dated] },
        ],
        [
            'items[0].id must be an absolute IRI, such as a URL or "urn:uuid:…", received "p 1"',
            { items: [{ id: "p 1", ...dated }] },
        ],
        [
            "items[0].updatedAt must be given when publishedAt is not, received undefined",
            { items: [{ id: "urn:1" }] },
        ],
        [
            'items[0].authors[0].url must be an absolute http or https URL, received "me"',
            { items: [{ id: "urn:1", ...dated, authors: [{ url: "me" }] }] },
        ],
        [
            "items[0].attachments[0].sizeInBytes must be a whole number of 0 or more, received 0.5",
            {
                items: [
                    {
                        id: "urn:1",
                        ...dated,
                        attachments: [
                            { url: "https://a.com/f", sizeInBytes: 0.5 },
                        ],
                    },
                ],
            },
        ],
    ])("throws: %s", (message, change) => {
        const feed = {
            title: "A",
            id: "urn:a",
            ...dated,
            items: [],
            ...change,
        };

        expect(() => formatAtomFeed(feed)).toThrow(
            new RangeError(`formatAtomFeed: ${message}`),
        );
    });
});

describe("formatAtomFeed years of dates", () => {
    const write = (date: string) =>
        formatAtomFeed({
            title: "T",
            url: "https://a.com/",
            items: [{ id: "urn:1", title: "I", publishedAt: new Date(date) }],
        });

    it.each(["0000-01-01T00:00:00Z", "9999-12-31T23:59:59Z"])(
        "writes %s",
        (date) => {
            const result = parseFeed(write(date));

            expect(result.success && result.feed.items[0]?.publishedAt).toEqual(
                new Date(date),
            );
        },
    );

    it.each(["-000001-12-31T23:59:59Z", "+010000-01-01T00:00:00Z"])(
        "refuses %s",
        (date) => {
            expect(() => write(date)).toThrow(RangeError);
            expect(() => write(date)).toThrow("of the years 0 to 9999");
        },
    );
});
