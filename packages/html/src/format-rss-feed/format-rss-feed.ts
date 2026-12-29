import { formatRfc2822Date } from "@sgx4u/date-time";
import { escapeHtml } from "../escape-html/escape-html.js";
import type { XmlElementNodeType } from "@sgx4u/data-format";
import {
    writeAddress,
    checkCount,
    checkDate,
    checkDuration,
    failValue,
} from "../utils/feed-writer.util.js";
import { findDurationIndex } from "../utils/duration.util.js";
import {
    createElement,
    createTextElement,
    writeXmlDocument,
} from "../utils/xml-writer.util.js";
import type {
    FeedAttachmentType,
    FeedAuthorType,
    FeedEpisodeType,
    FeedItemType,
    FeedPodcastType,
    FeedType,
} from "../types/feed.type.js";

type NodesType = (XmlElementNodeType | undefined)[];

/**
 * Text that a reader of HTML would take for markup, a reference or a line. HTML
 * reads some references without `;`, as `&region` for `®ion`.
 */
const markupPattern = /<[a-z!/?]|&[#a-z]|[\n\r]/i;

/**
 * Writes a feed as RSS 2.0, with the podcast tags when the feed has `podcast`.
 *
 * Serve the text as `application/rss+xml`. The link of the channel is `url`, or
 * `feedUrl` without it, and a missing description is the title. The `guid` of
 * an item is its `id`, or its `url` without one, and says that it is not a
 * permalink unless it equals the `url`. With both a `summary` and content, the
 * summary is the `description` and the content is `content:encoded`; otherwise
 * the one there is becomes the `description`. Plain text is escaped as HTML
 * there, with line breaks as `<br>`. An item with no text and no title gets an
 * empty `description`. `pubDate` is `publishedAt`, or `updatedAt` without it.
 * Dates are in UTC, and RSS keeps no milliseconds. The first author with an
 * email is written as `author` (`managingEditor` on the channel), and every
 * other author as `dc:creator`. An enclosure of unknown size has the length
 * `0`, and one of unknown type is `application/octet-stream`. Spaces and
 * control characters in an address are percent-encoded. Characters XML cannot
 * hold are removed.
 *
 * With `podcast`, pictures of items are `itunes:image`, and the author names
 * are also `itunes:author`; without it, pictures are `media:thumbnail`.
 * `episode` is always written, and so is `itunes:duration`: the duration of the
 * first attachment that is not a picture, or of the first when all are. Apple
 * Podcasts also needs `image`, `language`, `podcast.categories` and
 * `podcast.isExplicit`, and for each episode a `title`, an attachment and an
 * `id` or `url`. These are not checked.
 *
 * RSS has no place for `id` of the feed, `icon`, `externalUrl`, the `language`
 * of an item, the `url` and `avatar` of an author, `contentText` as something
 * other than HTML, or the `title` and other durations of attachments.
 *
 * @throws {RangeError} When neither `url` nor `feedUrl` is given, when an
 * address to write is not an absolute `http` or `https` URL, a date is not
 * valid or not of the years 0 to 9999, a size is not a whole number of 0 or
 * more, a duration is negative or not finite, or an episode or season number
 * is not a whole number of 1 or more.
 * @example
 * formatRssFeed({ title: "A & B", url: "https://a.com/", items: [] });
 * // '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>A &amp; B</title>\n    <link>https://a.com/</link>\n    <description>A &amp; B</description>\n  </channel>\n</rss>'
 *
 * @see {@link formatAtomFeed}
 * @see {@link formatJsonFeed}
 * @see {@link parseFeed}
 */
export function formatRssFeed(feed: FeedType): string {
    const url = writeAddress("formatRssFeed", "url", feed.url);
    const feedUrl = writeAddress("formatRssFeed", "feedUrl", feed.feedUrl);
    const link =
        url ??
        feedUrl ??
        failValue({
            writer: "formatRssFeed",
            name: "url",
            requirement: "given when feedUrl is not",
            value: undefined,
        });
    const channel = createElement("channel", [
        ...writeChannel(feed, link),
        ...writeChannelLinks(feed),
        ...(feed.podcast ? writePodcast(feed, feed.podcast) : []),
        ...feed.items.map((item, index) =>
            writeItem(item, `items[${String(index)}]`, feed.podcast),
        ),
    ]);

    return writeXmlDocument(
        createElement("rss", [channel], { version: "2.0" }),
    );
}

/** The elements of RSS itself for the channel. */
function writeChannel(feed: FeedType, link: string): NodesType {
    const image = writeAddress("formatRssFeed", "image", feed.image);
    const updatedAt = checkDate("formatRssFeed", "updatedAt", feed.updatedAt);
    const description = feed.description || feed.title;
    // Readers take a description as HTML, so text that looks like it is escaped.
    const written = markupPattern.test(description)
        ? writeHtml(description)
        : description;

    return [
        createElement("title", feed.title),
        createElement("link", link),
        createElement("description", written),
        createTextElement("language", feed.language),
        createTextElement("copyright", feed.copyright),
        ...writeAuthors(feed.authors, "managingEditor"),
        ...writeCategories(feed.categories),
        createTextElement("generator", feed.generator),
        image === undefined
            ? undefined
            : createElement("image", [
                  createElement("url", image),
                  createElement("title", feed.title),
                  createElement("link", link),
              ]),
        updatedAt && createElement("lastBuildDate", writeDate(updatedAt)),
    ];
}

/** Plain text as the HTML that shows it. */
function writeHtml(text: string): string {
    return escapeHtml(text).replaceAll(/\r\n?|\n/g, "<br>");
}

/** `author` or `managingEditor` once, and `dc:creator` for the others. */
function writeAuthors(authors: FeedAuthorType[] = [], name: string): NodesType {
    const main = authors.find((author) => author.email);

    return authors.map((author) => {
        const text =
            author.email && author.name
                ? `${author.email} (${author.name})`
                : author.email || author.name;

        return createTextElement(author === main ? name : "dc:creator", text);
    });
}

/** One `category` each. */
function writeCategories(categories: string[] = []): NodesType {
    return categories.map((category) =>
        createTextElement("category", category),
    );
}

/** A date as RSS writes it. */
function writeDate(date: Date): string {
    return formatRfc2822Date({ date, timeZone: "UTC" })!;
}

/** The `atom:link` elements of the feed, its next page and its hubs. */
function writeChannelLinks(feed: FeedType): NodesType {
    const links: [string, string, string | undefined][] = [
        ["self", "feedUrl", feed.feedUrl],
        ["next", "nextUrl", feed.nextUrl],
        ...(feed.hubUrls ?? []).map((hub, index): [string, string, string] => [
            "hub",
            `hubUrls[${String(index)}]`,
            hub,
        ]),
    ];

    return links.map(([relation, name, value]) => {
        const href = writeAddress("formatRssFeed", name, value);

        return href === undefined
            ? undefined
            : createElement("atom:link", [], {
                  href,
                  rel: relation,
                  type: relation === "hub" ? undefined : "application/rss+xml",
              });
    });
}

/** The `itunes` and `podcast` elements of the channel. */
function writePodcast(feed: FeedType, podcast: FeedPodcastType): NodesType {
    const image = writeAddress("formatRssFeed", "image", feed.image);
    const newFeedUrl = writeAddress(
        "formatRssFeed",
        "podcast.newFeedUrl",
        podcast.newFeedUrl,
    );
    const { owner } = podcast;

    return [
        createTextElement("itunes:author", writeNames(feed.authors)),
        image === undefined
            ? undefined
            : createElement("itunes:image", [], { href: image }),
        writeFlag("itunes:explicit", podcast.isExplicit, ["true", "false"]),
        ...(podcast.categories ?? []).map(({ name, subcategory }) =>
            createElement(
                "itunes:category",
                [
                    subcategory
                        ? createElement("itunes:category", [], {
                              text: subcategory,
                          })
                        : undefined,
                ],
                { text: name },
            ),
        ),
        createTextElement("itunes:type", podcast.type),
        owner &&
            createElement("itunes:owner", [
                createTextElement("itunes:name", owner.name),
                createTextElement("itunes:email", owner.email),
            ]),
        writeFlag("itunes:complete", podcast.isComplete, ["Yes", "No"]),
        writeFlag("itunes:block", podcast.isBlocked, ["Yes", "No"]),
        createTextElement("itunes:new-feed-url", newFeedUrl),
        writeFlag("podcast:locked", podcast.isLocked, ["yes", "no"]),
        createTextElement("podcast:guid", podcast.guid),
        ...(podcast.fundings ?? []).map(({ url, text }, index) =>
            createElement("podcast:funding", text, {
                url: writeAddress(
                    "formatRssFeed",
                    `podcast.fundings[${String(index)}].url`,
                    url,
                ),
            }),
        ),
    ];
}

/** The names of the authors, as `itunes:author` lists them. */
function writeNames(authors: FeedAuthorType[] = []): string {
    return authors.flatMap(({ name }) => (name ? [name] : [])).join(", ");
}

/** An element of one of two words, or nothing. */
function writeFlag(
    name: string,
    value: boolean | undefined,
    [yes, no]: [string, string],
): XmlElementNodeType | undefined {
    return value === undefined
        ? undefined
        : createElement(name, value ? yes : no);
}

/** One `item`. */
function writeItem(
    item: FeedItemType,
    path: string,
    podcast: FeedPodcastType | undefined,
): XmlElementNodeType {
    const writer = "formatRssFeed";
    const url = writeAddress(writer, `${path}.url`, item.url);
    const publishedAt = checkDate(
        writer,
        `${path}.publishedAt`,
        item.publishedAt,
    );
    const updatedAt = checkDate(writer, `${path}.updatedAt`, item.updatedAt);
    const published = publishedAt ?? updatedAt;
    const guid = item.id || url;
    const image = writeAddress(writer, `${path}.image`, item.image);
    const attachments = item.attachments ?? [];
    // Each duration is checked where its enclosure is written.
    const duration =
        attachments[findDurationIndex(attachments)]?.durationInSeconds;

    return createElement("item", [
        createTextElement("title", item.title),
        createTextElement("link", url),
        createTextElement("guid", guid, {
            isPermaLink: guid === url ? undefined : "false",
        }),
        ...writeText(item),
        ...writeAuthors(item.authors, "author"),
        ...writeCategories(item.categories),
        createTextElement(
            "comments",
            writeAddress(writer, `${path}.commentsUrl`, item.commentsUrl),
        ),
        published && createElement("pubDate", writeDate(published)),
        publishedAt && updatedAt
            ? createElement("atom:updated", updatedAt.toISOString())
            : undefined,
        ...attachments.map((attachment, index) =>
            writeEnclosure(attachment, `${path}.attachments[${String(index)}]`),
        ),
        image === undefined
            ? undefined
            : podcast
              ? createElement("itunes:image", [], { href: image })
              : createElement("media:thumbnail", [], { url: image }),
        podcast
            ? createTextElement("itunes:author", writeNames(item.authors))
            : undefined,
        duration === undefined
            ? undefined
            : createElement("itunes:duration", String(duration)),
        ...writeEpisode(item.episode ?? {}, `${path}.episode`),
    ]);
}

/** The `description` and `content:encoded` of an item. */
function writeText({
    title,
    summary,
    contentHtml,
    contentText,
}: FeedItemType): NodesType {
    const content =
        contentHtml || (contentText ? writeHtml(contentText) : undefined);
    const short = summary ? writeHtml(summary) : undefined;
    if (short !== undefined && content !== undefined) {
        return [
            createElement("description", short),
            createElement("content:encoded", content),
        ];
    }

    const only = content ?? short;
    if (only !== undefined) return [createElement("description", only)];

    // An item needs a title or a description.
    return title ? [] : [createElement("description")];
}

/** One `enclosure`, whose three attributes RSS requires. */
function writeEnclosure(
    { url, mimeType, sizeInBytes, durationInSeconds }: FeedAttachmentType,
    path: string,
): XmlElementNodeType {
    const writer = "formatRssFeed";
    checkDuration(writer, `${path}.durationInSeconds`, durationInSeconds);
    const size = checkCount({
        writer,
        name: `${path}.sizeInBytes`,
        value: sizeInBytes,
        minimum: 0,
    });

    return createElement("enclosure", [], {
        url: writeAddress(writer, `${path}.url`, url),
        length: String(size ?? 0),
        type: mimeType || "application/octet-stream",
    });
}

/** The podcast elements of an episode. */
function writeEpisode(episode: FeedEpisodeType, path: string): NodesType {
    const writer = "formatRssFeed";
    const [number, season] = (["number", "season"] as const).map((field) =>
        checkCount({
            writer,
            name: `${path}.${field}`,
            value: episode[field],
            minimum: 1,
        }),
    );
    const chapters = writeAddress(
        writer,
        `${path}.chaptersUrl`,
        episode.chaptersUrl,
    );

    return [
        createTextElement("itunes:episode", number?.toString()),
        createTextElement("itunes:season", season?.toString()),
        createTextElement("itunes:episodeType", episode.type),
        writeFlag("itunes:explicit", episode.isExplicit, ["true", "false"]),
        writeFlag("itunes:block", episode.isBlocked, ["Yes", "No"]),
        chapters === undefined
            ? undefined
            : createElement("podcast:chapters", [], {
                  url: chapters,
                  type: "application/json+chapters",
              }),
        ...(episode.transcripts ?? []).map(
            ({ url, mimeType, language }, index) =>
                createElement("podcast:transcript", [], {
                    url: writeAddress(
                        writer,
                        `${path}.transcripts[${String(index)}].url`,
                        url,
                    ),
                    type: mimeType,
                    language,
                }),
        ),
    ];
}
