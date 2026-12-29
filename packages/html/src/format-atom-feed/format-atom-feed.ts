import type { XmlElementNodeType } from "@sgx4u/data-format";
import { namespaces } from "../constants/namespaces.constant.js";
import {
    writeAddress,
    checkCount,
    checkDate,
    failValue,
} from "../utils/feed-writer.util.js";
import { writeIsoDate } from "../utils/iso-date.util.js";
import {
    createElement,
    createTextElement,
    writeXmlDocument,
} from "../utils/xml-writer.util.js";
import type {
    FeedAttachmentType,
    FeedAuthorType,
    FeedItemType,
    FeedType,
} from "../types/feed.type.js";

type NodesType = (XmlElementNodeType | undefined)[];

/** An entry with the date Atom requires of it. */
type EntryType = { element: XmlElementNodeType; updated: Date };

/**
 * Writes a feed as Atom 1.0.
 *
 * Serve the text as `application/atom+xml`. The `id` of the feed is `id`, or
 * `feedUrl`, or `url`, and that of an entry is its `id` or its `url`; Atom
 * requires an absolute IRI, such as a URL or `urn:uuid:…`. The `updated` of an
 * entry is `updatedAt`, or `publishedAt` without it, and that of the feed is
 * `updatedAt`, or the newest of the entries. The current time is never used.
 * Atom requires an author, so when the feed has none and an entry lacks one,
 * the title of the feed is its author. `contentHtml` wins over `contentText`,
 * and an entry with neither content nor `url` gets an empty `content`.
 * `image` of the feed is the `logo`, `language` is `xml:lang`, `commentsUrl`
 * is a `replies` link, and the picture of an entry is a `media:thumbnail`.
 * Spaces and control characters in an address are percent-encoded. Characters
 * XML cannot hold are removed.
 *
 * Atom has no place for `podcast`, `episode`, `externalUrl`, durations and
 * avatars.
 *
 * @throws {RangeError} When an id or a date is required and cannot be taken
 * from another field, when an id is not an absolute IRI, when an address to
 * write is not an absolute `http` or `https` URL, a date is not valid or not
 * of the years 0 to 9999, or a size is not a whole number of 0 or more.
 * @decision An `id` that is not an absolute IRI, such as `123`, throws instead of falling back to the `url`, because items often share one page address and their ids would repeat.
 * @example
 * formatAtomFeed({ title: "A", id: "urn:a", updatedAt: new Date(0), items: [] });
 * // '<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <id>urn:a</id>\n  <title>A</title>\n  <updated>1970-01-01T00:00:00Z</updated>\n</feed>'
 *
 * @see {@link formatRssFeed}
 * @see {@link formatJsonFeed}
 * @see {@link parseFeed}
 */
export function formatAtomFeed(feed: FeedType): string {
    const writer = "formatAtomFeed";
    const url = writeAddress(writer, "url", feed.url);
    const feedUrl = writeAddress(writer, "feedUrl", feed.feedUrl);
    const id = checkId(
        "id",
        feed.id || feedUrl || url,
        "given when feedUrl and url are not",
    );
    const entries = feed.items.map((item, index) =>
        writeEntry(item, `items[${String(index)}]`),
    );
    const updated =
        checkDate(writer, "updatedAt", feed.updatedAt) ??
        findNewest(entries) ??
        failValue({
            writer,
            name: "updatedAt",
            requirement: "given when no item has a date",
            value: undefined,
        });
    const authors = writeAuthors(feed.authors, "authors");
    const isAuthorNeeded =
        authors.length === 0 &&
        feed.items.some((item) => !item.authors?.some(hasAuthor));
    const root = createElement(
        "feed",
        [
            createElement("id", id),
            createElement("title", feed.title),
            createElement("updated", writeIsoDate(updated)),
            createTextElement("subtitle", feed.description),
            ...(isAuthorNeeded
                ? [createElement("author", [createElement("name", feed.title)])]
                : authors),
            ...writeFeedLinks(feed),
            ...writeCategories(feed.categories),
            createTextElement("generator", feed.generator),
            createTextElement("icon", writeAddress(writer, "icon", feed.icon)),
            createTextElement(
                "logo",
                writeAddress(writer, "image", feed.image),
            ),
            createTextElement("rights", feed.copyright),
            ...entries.map((entry) => entry.element),
        ],
        { xmlns: namespaces.atom, "xml:lang": feed.language || undefined },
    );

    return writeXmlDocument(root);
}

/** The id, which must be there and absolute. */
function checkId(
    name: string,
    value: string | undefined,
    missing: string,
): string {
    if (value !== undefined && /^[a-z][a-z\d+.-]*:\S+$/i.test(value)) {
        return value;
    }

    return failValue({
        writer: "formatAtomFeed",
        name,
        requirement:
            value === undefined
                ? missing
                : 'an absolute IRI, such as a URL or "urn:uuid:…"',
        value,
    });
}

/** One `entry` and its date. */
function writeEntry(item: FeedItemType, path: string): EntryType {
    const writer = "formatAtomFeed";
    const url = writeAddress(writer, `${path}.url`, item.url);
    const id = checkId(`${path}.id`, item.id || url, "given when url is not");
    const publishedAt = checkDate(
        writer,
        `${path}.publishedAt`,
        item.publishedAt,
    );
    const updated =
        checkDate(writer, `${path}.updatedAt`, item.updatedAt) ??
        publishedAt ??
        failValue({
            writer,
            name: `${path}.updatedAt`,
            requirement: "given when publishedAt is not",
            value: undefined,
        });
    const image = writeAddress(writer, `${path}.image`, item.image);
    const element = createElement(
        "entry",
        [
            createElement("id", id),
            createElement("title", item.title ?? ""),
            createElement("updated", writeIsoDate(updated)),
            publishedAt &&
                createElement("published", writeIsoDate(publishedAt)),
            ...writeAuthors(item.authors, `${path}.authors`),
            ...writeEntryLinks(item, url, path),
            ...writeCategories(item.categories),
            createTextElement("summary", item.summary),
            writeContent(item, url),
            image === undefined
                ? undefined
                : createElement("media:thumbnail", [], { url: image }),
        ],
        { "xml:lang": item.language || undefined },
    );

    return { element, updated };
}

/** The latest date of the entries. */
function findNewest(entries: EntryType[]): Date | undefined {
    let newest: Date | undefined;
    for (const { updated } of entries) {
        if (newest === undefined || updated > newest) newest = updated;
    }

    return newest;
}

/** The `author` elements. Atom requires a name in each. */
function writeAuthors(
    authors: FeedAuthorType[] = [],
    path: string,
): XmlElementNodeType[] {
    return authors.flatMap((author, index) => {
        if (!hasAuthor(author)) return [];
        const url = writeAddress(
            "formatAtomFeed",
            `${path}[${String(index)}].url`,
            author.url,
        );

        return [
            createElement("author", [
                createElement("name", author.name || author.email || url || ""),
                createTextElement("email", author.email),
                createTextElement("uri", url),
            ]),
        ];
    });
}

/** Whether there is something of the author to write. */
function hasAuthor({ name, email, url }: FeedAuthorType): boolean {
    return Boolean(name || email || url);
}

/** The links of the feed. */
function writeFeedLinks(feed: FeedType): NodesType {
    return [
        writeLink("alternate", "url", feed.url),
        writeLink("self", "feedUrl", feed.feedUrl, "application/atom+xml"),
        writeLink("next", "nextUrl", feed.nextUrl),
        ...(feed.hubUrls ?? []).map((hub, index) =>
            writeLink("hub", `hubUrls[${String(index)}]`, hub),
        ),
    ];
}

/** A `link`, or nothing without an address. */
function writeLink(
    relation: string,
    name: string,
    value: string | undefined,
    type?: string,
): XmlElementNodeType | undefined {
    const href = writeAddress("formatAtomFeed", name, value);

    return href === undefined
        ? undefined
        : createElement("link", [], { href, rel: relation, type });
}

/** The links of an entry: its page, its comments and its files. */
function writeEntryLinks(
    item: FeedItemType,
    url: string | undefined,
    path: string,
): NodesType {
    return [
        writeLink("alternate", `${path}.url`, url),
        writeLink(
            "replies",
            `${path}.commentsUrl`,
            item.commentsUrl,
            "text/html",
        ),
        ...(item.attachments ?? []).map((attachment, index) =>
            writeEnclosure(attachment, `${path}.attachments[${String(index)}]`),
        ),
    ];
}

/** One `enclosure` link. */
function writeEnclosure(
    { url, mimeType, title, sizeInBytes }: FeedAttachmentType,
    path: string,
): XmlElementNodeType {
    const writer = "formatAtomFeed";

    return createElement("link", [], {
        href: writeAddress(writer, `${path}.url`, url),
        rel: "enclosure",
        type: mimeType || undefined,
        title: title || undefined,
        length: checkCount({
            writer,
            name: `${path}.sizeInBytes`,
            value: sizeInBytes,
            minimum: 0,
        })?.toString(),
    });
}

/** One `category` each. */
function writeCategories(categories: string[] = []): XmlElementNodeType[] {
    return categories.map((term) => createElement("category", [], { term }));
}

/** The `content`, which an entry without a page must have. */
function writeContent(
    { contentHtml, contentText }: FeedItemType,
    url: string | undefined,
): XmlElementNodeType | undefined {
    if (contentHtml) {
        return createElement("content", contentHtml, { type: "html" });
    }
    if (contentText) {
        return createElement("content", contentText, { type: "text" });
    }

    return url === undefined ? createElement("content") : undefined;
}
