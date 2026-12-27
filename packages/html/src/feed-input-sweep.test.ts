import { describe, expect, it } from "vitest";
import * as feedTopic from "./topics/feed.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with awkward texts. A call may only return: any throw fails, and every
 * argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const feed = {
    id: "urn:a",
    title: "A",
    url: "https://a.com/",
    updatedAt: new Date(0),
    authors: [{ name: "N" }],
    categories: ["c"],
    podcast: { categories: [{ name: "Arts" }] },
    items: [
        {
            id: "urn:1",
            url: "https://a.com/1",
            publishedAt: new Date(0),
            attachments: [{ url: "https://a.com/1.mp3" }],
            episode: { number: 1 },
        },
    ],
};

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    formatAtomFeed: feed,
    formatJsonFeed: feed,
    formatRssFeed: feed,
    parseFeed: "<rss><channel><item/></channel></rss>",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "<",
    "&",
    "<rss",
    "<?xml",
    "<!DOCTYPE",
    "<![CDATA[",
    "{",
    '{"version":"https://jsonfeed.org/version/1","__proto__":1,"items":[null,[],{"id":null}]}',
    "<rss><channel><title>__proto__</title><item><constructor/></item></channel></rss>",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
];

const awkwardTitles = ["", "\u0000", "\uD800", "__proto__", "x".repeat(10_000)];

const functions = feedTopic as unknown as Record<
    string,
    (argument: unknown) => unknown
>;

function freeze<Value>(value: Value): Value {
    if (value !== null && typeof value === "object") {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}

describe("input sweep", () => {
    it("has one ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(
            Object.keys(feedTopic).sort(),
        );
    });

    it.each(Object.keys(ordinaryArguments))("%s only returns", (name) => {
        const awkward =
            name === "parseFeed"
                ? [
                      ...awkwardTexts,
                      ...awkwardTexts.map((text) => ({ text, url: "not one" })),
                  ]
                : [
                      {
                          title: "",
                          url: "https://a.com/",
                          id: "urn:a",
                          updatedAt: new Date(0),
                          items: [],
                      },
                      ...awkwardTitles.map((title) => ({
                          ...feed,
                          title,
                          items: [
                              { ...feed.items[0], title, contentText: title },
                          ],
                      })),
                  ];

        for (const argument of [ordinaryArguments[name], ...awkward]) {
            expect(() => functions[name]!(freeze(argument))).not.toThrow();
        }
    });
});
