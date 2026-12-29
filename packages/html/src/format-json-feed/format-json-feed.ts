import {
    writeAddress,
    checkCount,
    checkDate,
    checkDuration,
    failValue,
} from "../utils/feed-writer.util.js";
import { writeIsoDate } from "../utils/iso-date.util.js";
import type {
    FeedAttachmentType,
    FeedAuthorType,
    FeedItemType,
    FeedType,
} from "../types/feed.type.js";

/**
 * Writes a feed as JSON Feed 1.1, indented by two spaces.
 *
 * Serve the text as `application/feed+json`. The `id` of an item is its `id`,
 * or its `url`. Both content fields are written when given; with neither,
 * `content_text` is the `summary`, the `title` or `""`, because an item needs
 * one. `image` of the feed is `icon`, `icon` is `favicon`, `hubUrls` are
 * `WebSub` hubs and `podcast.isComplete` is `expired`. The email of an author
 * without a `url` is written as a `mailto:` URL, which `parseFeed` reads back
 * as the email. An attachment of unknown type is `application/octet-stream`,
 * because the type is required. Spaces and control characters in an address
 * are percent-encoded.
 *
 * JSON Feed has no place for the `id` of the feed, `copyright`, `generator`,
 * `updatedAt` of the feed, its categories, `commentsUrl`, `episode` and the
 * other podcast fields, and it has no email for an author who has a `url`.
 *
 * @throws {RangeError} When an item has neither `id` nor `url`, when an
 * address to write is not an absolute `http` or `https` URL, a date is not
 * valid or not of the years 0 to 9999, a size is not a whole number of 0 or
 * more, or a duration is negative or not finite.
 * @example
 * formatJsonFeed({ title: "A", items: [] });
 * // '{\n  "version": "https://jsonfeed.org/version/1.1",\n  "title": "A",\n  "items": []\n}'
 *
 * @see {@link formatRssFeed}
 * @see {@link formatAtomFeed}
 * @see {@link parseFeed}
 */
export function formatJsonFeed(feed: FeedType): string {
    const writer = "formatJsonFeed";
    const document = {
        version: "https://jsonfeed.org/version/1.1",
        title: feed.title,
        home_page_url: writeAddress(writer, "url", feed.url),
        feed_url: writeAddress(writer, "feedUrl", feed.feedUrl),
        description: feed.description || undefined,
        next_url: writeAddress(writer, "nextUrl", feed.nextUrl),
        icon: writeAddress(writer, "image", feed.image),
        favicon: writeAddress(writer, "icon", feed.icon),
        authors: writeAuthors(feed.authors, "authors"),
        language: feed.language || undefined,
        expired: feed.podcast?.isComplete || undefined,
        hubs: writeList(
            (feed.hubUrls ?? []).map((hub, index) => ({
                type: "WebSub",
                url: writeAddress(writer, `hubUrls[${String(index)}]`, hub),
            })),
        ),
        items: feed.items.map((item, index) =>
            writeItem(item, `items[${String(index)}]`),
        ),
    };

    // `stringify` leaves out the fields that are `undefined`.
    return JSON.stringify(document, null, 2);
}

/** The authors that have something JSON Feed can hold. */
function writeAuthors(
    authors: FeedAuthorType[] = [],
    path: string,
): object[] | undefined {
    const writer = "formatJsonFeed";

    return writeList(
        authors.flatMap((author, index) => {
            const field = `${path}[${String(index)}]`;
            const url =
                writeAddress(writer, `${field}.url`, author.url) ??
                (author.email ? `mailto:${author.email}` : undefined);
            const avatar = writeAddress(
                writer,
                `${field}.avatar`,
                author.avatar,
            );

            return author.name || url || avatar
                ? [{ name: author.name || undefined, url, avatar }]
                : [];
        }),
    );
}

/** The list, or `undefined` when it is empty. */
function writeList<Value>(values: Value[]): Value[] | undefined {
    return values.length === 0 ? undefined : values;
}

/** One item. */
function writeItem(item: FeedItemType, path: string): object {
    const writer = "formatJsonFeed";
    const url = writeAddress(writer, `${path}.url`, item.url);
    const id =
        item.id ||
        url ||
        failValue({
            writer,
            name: `${path}.id`,
            requirement: "given when url is not",
            value: undefined,
        });
    const contentHtml = item.contentHtml || undefined;
    const contentText = item.contentText || undefined;
    const publishedAt = checkDate(
        writer,
        `${path}.publishedAt`,
        item.publishedAt,
    );
    const updatedAt = checkDate(writer, `${path}.updatedAt`, item.updatedAt);

    return {
        id,
        url,
        external_url: writeAddress(
            writer,
            `${path}.externalUrl`,
            item.externalUrl,
        ),
        title: item.title || undefined,
        content_html: contentHtml,
        content_text:
            contentHtml === undefined && contentText === undefined
                ? item.summary || item.title || ""
                : contentText,
        summary: item.summary || undefined,
        image: writeAddress(writer, `${path}.image`, item.image),
        date_published: publishedAt && writeIsoDate(publishedAt),
        date_modified: updatedAt && writeIsoDate(updatedAt),
        authors: writeAuthors(item.authors, `${path}.authors`),
        tags: writeList(item.categories ?? []),
        language: item.language || undefined,
        attachments: writeList(
            (item.attachments ?? []).map((attachment, index) =>
                writeAttachment(
                    attachment,
                    `${path}.attachments[${String(index)}]`,
                ),
            ),
        ),
    };
}

/** One attachment. */
function writeAttachment(
    {
        url,
        mimeType,
        title,
        sizeInBytes,
        durationInSeconds,
    }: FeedAttachmentType,
    path: string,
): object {
    const writer = "formatJsonFeed";

    return {
        url: writeAddress(writer, `${path}.url`, url),
        mime_type: mimeType || "application/octet-stream",
        title: title || undefined,
        size_in_bytes: checkCount({
            writer,
            name: `${path}.sizeInBytes`,
            value: sizeInBytes,
            minimum: 0,
        }),
        duration_in_seconds: checkDuration(
            writer,
            `${path}.durationInSeconds`,
            durationInSeconds,
        ),
    };
}
