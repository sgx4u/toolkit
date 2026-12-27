import { describe, expect, it } from "vitest";
import { formatRssFeed } from "./format-rss-feed.js";
import { parseFeed } from "../parse-feed/parse-feed.js";
import type { FeedType } from "../types/feed.type.js";

const full: FeedType = {
    title: "T & <b>",
    url: "https://a.com/",
    feedUrl: "https://a.com/rss",
    nextUrl: "https://a.com/rss?2",
    hubUrls: ["https://hub.com/"],
    description: "d <x> &amp; e\nf",
    language: "en-IN",
    copyright: "c",
    generator: "g",
    image: "https://a.com/i.png",
    updatedAt: new Date("2026-01-02T03:04:05Z"),
    authors: [{ name: "N", email: "n@a.com" }, { name: "M" }],
    categories: ["x", "y"],
    podcast: {
        isExplicit: false,
        categories: [{ name: "Arts", subcategory: "Books" }, { name: "News" }],
        type: "serial",
        owner: { name: "O", email: "o@a.com" },
        isComplete: true,
        isBlocked: false,
        isLocked: true,
        guid: "g-1",
        newFeedUrl: "https://a.com/new",
        fundings: [{ url: "https://a.com/give", text: "Give" }],
    },
    items: [
        {
            id: "urn:1",
            url: "https://a.com/1",
            commentsUrl: "https://a.com/1#c",
            title: "One",
            summary: "sum\nline",
            contentHtml: "<p>x &amp; y</p>",
            image: "https://a.com/1.png",
            publishedAt: new Date("2026-01-01T00:00:00Z"),
            updatedAt: new Date("2026-01-01T10:00:00.500Z"),
            authors: [{ name: "N", email: "n@a.com" }],
            categories: ["c"],
            attachments: [
                {
                    url: "https://a.com/1.mp3",
                    mimeType: "audio/mpeg",
                    sizeInBytes: 10,
                    durationInSeconds: 1801,
                },
            ],
            episode: {
                number: 1,
                season: 2,
                type: "full",
                isExplicit: true,
                isBlocked: false,
                chaptersUrl: "https://a.com/ch.json",
                transcripts: [
                    {
                        url: "https://a.com/t.vtt",
                        mimeType: "text/vtt",
                        language: "en",
                    },
                ],
            },
        },
    ],
};

describe("formatRssFeed", () => {
    it("writes the smallest feed", () => {
        expect(
            formatRssFeed({ title: "A & B", url: "https://a.com/", items: [] }),
        ).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>A &amp; B</title>
    <link>https://a.com/</link>
    <description>A &amp; B</description>
  </channel>
</rss>`);
    });

    it("writes what parseFeed reads back equal", () => {
        expect(parseFeed(formatRssFeed(full))).toEqual({
            success: true,
            format: "rss",
            feed: full,
        });
    });

    it("uses images as media:thumbnail without podcast", () => {
        const text = formatRssFeed({
            title: "A",
            feedUrl: "https://a.com/rss",
            items: [
                {
                    url: "https://a.com/1",
                    contentText: "a < b\nc",
                    image: "https://a.com/1.png",
                    updatedAt: new Date(0),
                    attachments: [{ url: "https://a.com/f" }],
                    authors: [
                        { url: "https://a.com/me" },
                        { email: "e@a.com" },
                        { email: "f@a.com" },
                    ],
                },
                { id: "x", summary: "s" },
                {},
            ],
        });

        expect(text).toContain("<guid>https://a.com/1</guid>");
        expect(text).toContain('<guid isPermaLink="false">x</guid>');
        expect(text).toContain(
            "<description>a &amp;lt; b&lt;br&gt;c</description>",
        );
        expect(text).toContain('<media:thumbnail url="https://a.com/1.png"/>');
        expect(text).toContain(
            "<pubDate>Thu, 01 Jan 1970 00:00:00 +0000</pubDate>",
        );
        expect(text).toContain(
            '<enclosure url="https://a.com/f" length="0" type="application/octet-stream"/>',
        );
        expect(text).toContain("<author>e@a.com</author>");
        expect(text).toContain("<dc:creator>f@a.com</dc:creator>");
        expect(text).toContain("<description/>");
        expect(text).not.toContain("atom:updated");
        expect(text).not.toContain("itunes");
    });

    it("keeps the name of an author whose email is empty", () => {
        const authors = [{ name: "Jane", email: "" }];
        const text = formatRssFeed({
            title: "A",
            url: "https://a.com/",
            authors,
            items: [
                {
                    title: "x",
                    authors: [...authors, { name: "Bo", email: "b@a.com" }],
                },
            ],
        });

        expect(text.match(/<dc:creator>Jane<\/dc:creator>/g)).toHaveLength(2);
        expect(text).toContain("<author>b@a.com (Bo)</author>");
    });

    it("encodes the spaces of addresses", () => {
        const text = formatRssFeed({
            title: "A",
            url: "https://a.com/my show",
            items: [
                {
                    url: "https://a.com/my page",
                    attachments: [{ url: "https://a.com/My Episode.mp3" }],
                },
            ],
        });

        expect(text).toContain("<link>https://a.com/my%20show</link>");
        expect(text).toContain("<guid>https://a.com/my%20page</guid>");
        expect(text).toContain('url="https://a.com/My%20Episode.mp3"');
    });

    it("removes characters XML cannot hold", () => {
        const text = formatRssFeed({
            title: "a\u0000b\uD800",
            url: "https://a.com/",
            items: [],
        });

        expect(text).toContain("<title>ab</title>");
    });

    it.each<[string, Partial<FeedType>]>([
        [
            "url must be given when feedUrl is not, received undefined",
            { url: undefined as never },
        ],
        [
            'url must be an absolute http or https URL, received "/a"',
            { url: "/a" },
        ],
        [
            'items[0].url must be an absolute http or https URL, received "javascript:x"',
            { items: [{ url: "javascript:x" }] },
        ],
        [
            "updatedAt must be a valid Date of the years 0 to 9999, received Invalid Date",
            { updatedAt: new Date("x") },
        ],
        [
            "items[0].attachments[0].sizeInBytes must be a whole number of 0 or more, received -1",
            {
                items: [
                    {
                        attachments: [
                            { url: "https://a.com/f", sizeInBytes: -1 },
                        ],
                    },
                ],
            },
        ],
        [
            "items[0].attachments[0].durationInSeconds must be a number of 0 or more, received Infinity",
            {
                items: [
                    {
                        attachments: [
                            {
                                url: "https://a.com/f",
                                durationInSeconds: Infinity,
                            },
                        ],
                    },
                ],
            },
        ],
        [
            "items[0].episode.number must be a whole number of 1 or more, received 0",
            { items: [{ episode: { number: 0 } }] },
        ],
        [
            "items[0].episode.season must be a whole number of 1 or more, received 1.5",
            { items: [{ episode: { season: 1.5 } }] },
        ],
    ])("throws: %s", (message, change) => {
        const feed = {
            title: "A",
            url: "https://a.com/",
            items: [],
            ...change,
        };

        expect(() => formatRssFeed(feed)).toThrow(
            new RangeError(`formatRssFeed: ${message}`),
        );
    });
});

describe("formatRssFeed description", () => {
    it.each([
        "See https://a.com/?lang=en&region=eu",
        "?x=1&copy=2&times=3",
        "R&D &lt",
        "a &#38 b",
        "Fish &amp chips",
        "AT&T",
    ])("reads back the plain text %s", (description) => {
        for (const feed of [
            { title: "T", description },
            { title: description },
        ]) {
            const result = parseFeed(
                formatRssFeed({ ...feed, url: "https://a.com/", items: [] }),
            );

            expect(result.success && result.feed.description).toBe(description);
        }
    });

    it("writes one author element and dc:creator for the others", () => {
        const authors = [
            { name: "A", email: "a@a.com" },
            { name: "B", email: "b@a.com" },
        ];
        const text = formatRssFeed({
            title: "T",
            url: "https://a.com/",
            authors,
            items: [{ title: "I", authors }],
        });

        expect(text).toContain("<managingEditor>a@a.com (A)</managingEditor>");
        expect(text).toContain("<author>a@a.com (A)</author>");
        expect(
            text.match(/<dc:creator>b@a\.com \(B\)<\/dc:creator>/g),
        ).toHaveLength(2);
    });

    it("writes the duration of the first attachment that is not a picture", () => {
        const feed: FeedType = {
            title: "T",
            url: "https://a.com/",
            items: [
                {
                    attachments: [
                        { url: "https://a.com/i.jpg", mimeType: "image/jpeg" },
                        {
                            url: "https://a.com/1.mp3",
                            mimeType: "audio/mpeg",
                            durationInSeconds: 60,
                        },
                    ],
                },
            ],
        };
        const text = formatRssFeed(feed);
        const read = parseFeed(text);

        expect(text).toContain("<itunes:duration>60</itunes:duration>");
        expect(
            read.success && read.feed.items[0]?.attachments?.[1],
        ).toMatchObject({ durationInSeconds: 60 });
    });
});

describe("formatRssFeed years of dates", () => {
    const write = (date: string) =>
        formatRssFeed({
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

it("is read back with plain spaces in a description and a summary", () => {
    const written = formatRssFeed({
        title: "10\u00a0km",
        url: "https://a.com/",
        description: "10\u00a0km\tor  more",
        items: [{ id: "1", summary: "5\u00a0kg", contentText: "x" }],
    });

    expect(parseFeed(written)).toMatchObject({
        feed: {
            title: "10\u00a0km",
            description: "10 km or more",
            items: [{ summary: "5 kg" }],
        },
    });
});
