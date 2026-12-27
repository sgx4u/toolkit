import { describe, expect, it } from "vitest";
import { formatJsonFeed } from "./format-json-feed.js";
import { parseFeed } from "../parse-feed/parse-feed.js";
import type { FeedType } from "../types/feed.type.js";

const full: FeedType = {
    title: "T",
    url: "https://a.com/",
    feedUrl: "https://a.com/feed.json",
    nextUrl: "https://a.com/2.json",
    hubUrls: ["https://hub.com/"],
    description: "d",
    language: "en",
    image: "https://a.com/i.png",
    icon: "https://a.com/ic.png",
    authors: [
        { name: "N", url: "https://a.com/n", avatar: "https://a.com/n.png" },
        { email: "e@a.com" },
    ],
    podcast: { isComplete: true },
    items: [
        {
            id: "1",
            url: "https://a.com/1",
            externalUrl: "https://b.com/",
            title: "One",
            summary: "s",
            contentText: "text",
            contentHtml: "<p>html</p>",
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
                    durationInSeconds: 1801,
                },
            ],
        },
    ],
};

describe("formatJsonFeed", () => {
    it("writes the smallest feed", () => {
        expect(formatJsonFeed({ title: "A", items: [] })).toBe(
            '{\n  "version": "https://jsonfeed.org/version/1.1",\n  "title": "A",\n  "items": []\n}',
        );
    });

    it("writes what parseFeed reads back equal", () => {
        expect(parseFeed(formatJsonFeed(full))).toEqual({
            success: true,
            format: "json",
            feed: full,
        });
    });

    it("fills what JSON Feed requires", () => {
        const feed = JSON.parse(
            formatJsonFeed({
                title: "A",
                authors: [{}],
                items: [
                    { url: "https://a.com/1", summary: "s", title: "t" },
                    { id: "2", summary: "", title: "t" },
                    { id: "3", attachments: [{ url: "https://a.com/f" }] },
                ],
            }),
        ) as { authors?: unknown; items: Record<string, unknown>[] };

        expect(feed.authors).toBeUndefined();
        expect(feed.items).toEqual([
            {
                id: "https://a.com/1",
                url: "https://a.com/1",
                title: "t",
                content_text: "s",
                summary: "s",
            },
            { id: "2", title: "t", content_text: "t" },
            {
                id: "3",
                content_text: "",
                attachments: [
                    {
                        url: "https://a.com/f",
                        mime_type: "application/octet-stream",
                    },
                ],
            },
        ]);
    });

    it("encodes the spaces of addresses, and of an id taken from one", () => {
        const feed = JSON.parse(
            formatJsonFeed({
                title: "A",
                url: "https://a.com/my show",
                items: [
                    {
                        url: "https://a.com/my page",
                        attachments: [{ url: "https://a.com/My Episode.mp3" }],
                    },
                ],
            }),
        ) as object;

        expect(feed).toMatchObject({
            home_page_url: "https://a.com/my%20show",
            items: [
                {
                    id: "https://a.com/my%20page",
                    url: "https://a.com/my%20page",
                    attachments: [{ url: "https://a.com/My%20Episode.mp3" }],
                },
            ],
        });
    });

    it.each<[string, Partial<FeedType>]>([
        [
            "items[0].id must be given when url is not, received undefined",
            { items: [{ title: "x" }] },
        ],
        [
            'hubUrls[0] must be an absolute http or https URL, received ""',
            { hubUrls: [""] },
        ],
        [
            'authors[0].avatar must be an absolute http or https URL, received "a.png"',
            { authors: [{ avatar: "a.png" }] },
        ],
        [
            "items[0].publishedAt must be a valid Date of the years 0 to 9999, received Invalid Date",
            { items: [{ id: "1", publishedAt: new Date("x") }] },
        ],
        [
            "items[0].attachments[0].durationInSeconds must be a number of 0 or more, received NaN",
            {
                items: [
                    {
                        id: "1",
                        attachments: [
                            {
                                url: "https://a.com/f",
                                durationInSeconds: Number.NaN,
                            },
                        ],
                    },
                ],
            },
        ],
    ])("throws: %s", (message, change) => {
        const feed = { title: "A", items: [], ...change };

        expect(() => formatJsonFeed(feed)).toThrow(
            new RangeError(`formatJsonFeed: ${message}`),
        );
    });
});

describe("formatJsonFeed years of dates", () => {
    const write = (date: string) =>
        formatJsonFeed({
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
