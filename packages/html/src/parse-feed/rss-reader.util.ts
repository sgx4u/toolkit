import { stripHtml } from "../strip-html/strip-html.js";
import type { XmlElementNodeType } from "@sgx4u/data-format";
import { readAtomAuthors } from "./atom-reader.util.js";
import {
    compact,
    decodeTitle,
    mergeAttachments,
    present,
    readAuthorText,
    readDate,
    readDuration,
    readFlag,
    readPositiveInteger,
    readYes,
} from "./feed-values.util.js";
import {
    readAttachment,
    readImage,
    readMediaAttachments,
    readMediaDescription,
} from "./media.util.js";
import {
    findChild,
    findChildren,
    readAddress,
    readMarkup,
    readText,
    readTexts,
    useChannelLink,
} from "./xml-tree.util.js";
import { isFullHttpUrl } from "../utils/http-url.util.js";
import { findDurationIndex } from "../utils/duration.util.js";
import type { FeedDocumentType } from "./xml-tree.util.js";
import type {
    FeedAttachmentType,
    FeedAuthorType,
    FeedEpisodeType,
    FeedItemType,
    FeedPodcastType,
    FeedType,
} from "../types/feed.type.js";

type FeedCategoryType = NonNullable<FeedPodcastType["categories"]>[number];

/** Reads RSS 0.9x and 2.0, and the RDF forms of RSS 0.90 and 1.0. */
export function readRssFeed(document: FeedDocumentType): FeedType | undefined {
    const { root } = document;
    const channel = findChild(root, "channel");
    const loose = findChildren(root, "item");
    if (channel === undefined && loose.length === 0) return undefined;

    const feed = channel ?? root;
    const link =
        readAddress(document, feed, readText(feed, "link")) ??
        readLink(document, feed, "alternate");
    useChannelLink(document, link);
    const items = [
        ...(channel === undefined ? [] : findChildren(channel, "item")),
        ...loose,
    ];

    return {
        ...compact<Omit<FeedType, "title" | "items">>({
            url: link,
            feedUrl: readLink(document, feed, "self"),
            nextUrl: readLink(document, feed, "next"),
            hubUrls: present(
                findChildren(feed, "atom:link")
                    .filter((hub) => hub.attributes["rel"] === "hub")
                    .map((hub) =>
                        readAddress(document, hub, hub.attributes["href"]),
                    ),
            ),
            description: stripHtml(readDescription(feed)),
            language:
                readText(feed, "language") || readText(feed, "dc:language"),
            copyright:
                readText(feed, "copyright") || readText(feed, "dc:rights"),
            generator: readText(feed, "generator"),
            image: readChannelImage(document, feed),
            updatedAt:
                readDate(readText(feed, "lastBuildDate")) ??
                readDate(readText(feed, "pubDate")) ??
                readDate(readText(feed, "dc:date")) ??
                readDate(readText(feed, "atom:updated")),
            authors: readAuthors(document, feed, ["managingEditor", "author"]),
            categories: readCategories(feed),
            podcast: readPodcast(document, feed),
        }),
        title: readTitle(feed),
        items: items.map((item) => readItem(document, item)),
    };
}

/** The address of the first `atom:link` with this relation. */
function readLink(
    document: FeedDocumentType,
    element: XmlElementNodeType,
    relation: string,
): string | undefined {
    const link = findChildren(element, "atom:link").find(
        ({ attributes }) => (attributes["rel"] ?? "alternate") === relation,
    );

    return link && readAddress(document, link, link.attributes["href"]);
}

/** The HTML of the description, or of `dc:description` without one. */
function readDescription(element: XmlElementNodeType): string {
    return (
        readMarkup(findChild(element, "description")) ||
        readMarkup(findChild(element, "dc:description"))
    );
}

/** The picture of the channel. RSS 1.0 keeps `image` beside the channel. */
function readChannelImage(
    document: FeedDocumentType,
    channel: XmlElementNodeType,
): string | undefined {
    const itunes = findChild(channel, "itunes:image");
    // The channel of RSS 1.0 has an empty `image` that only points to the
    // one with the address, so the first `image` with an address counts.
    const [image] = present(
        [channel, document.root].map((parent) => {
            const element = findChild(parent, "image");

            return (
                element &&
                readAddress(document, element, readText(element, "url"))
            );
        }),
    );

    return (
        (itunes && readAddress(document, itunes, itunes.attributes["href"])) ??
        image
    );
}

/**
 * The elements of `names` and `dc:creator`, else `atom:author`, else
 * `itunes:author`.
 */
function readAuthors(
    document: FeedDocumentType,
    element: XmlElementNodeType,
    names: string[],
): FeedAuthorType[] {
    const authors = present(
        [
            ...names.flatMap((name) => readTexts(element, name)),
            ...readTexts(element, "dc:creator"),
        ].map(readAuthorText),
    );

    if (authors.length > 0) return authors;
    const atom = readAtomAuthors(document, element, "atom:");

    return atom.length > 0
        ? atom
        : present(readTexts(element, "itunes:author").map(readAuthorText));
}

/** The `category` and `dc:subject` texts. */
function readCategories(element: XmlElementNodeType): string[] {
    return [
        ...readTexts(element, "category"),
        ...readTexts(element, "dc:subject"),
    ];
}

/** The podcast fields of a channel, if it has any. */
function readPodcast(
    document: FeedDocumentType,
    channel: XmlElementNodeType,
): FeedPodcastType | undefined {
    const owner = findChild(channel, "itunes:owner");
    const type = readText(channel, "itunes:type").toLowerCase();
    const newFeedUrl = findChild(channel, "itunes:new-feed-url");

    return compact<FeedPodcastType>({
        isExplicit: readFlag(readText(channel, "itunes:explicit")),
        categories: findChildren(channel, "itunes:category").flatMap(
            readPodcastCategory,
        ),
        type: type === "episodic" || type === "serial" ? type : undefined,
        owner:
            owner &&
            compact<NonNullable<FeedPodcastType["owner"]>>({
                name: readText(owner, "itunes:name"),
                email: readText(owner, "itunes:email"),
            }),
        isComplete: readYes(readText(channel, "itunes:complete")),
        isBlocked: readYes(readText(channel, "itunes:block")),
        isLocked: readFlag(readText(channel, "podcast:locked")),
        guid: readText(channel, "podcast:guid"),
        newFeedUrl:
            newFeedUrl &&
            readAddress(
                document,
                newFeedUrl,
                readText(channel, "itunes:new-feed-url"),
            ),
        fundings: present(
            findChildren(channel, "podcast:funding").map((funding) => {
                const url = readAddress(
                    document,
                    funding,
                    funding.attributes["url"],
                );

                return url === undefined
                    ? undefined
                    : { url, text: readMarkup(funding) };
            }),
        ),
    });
}

/** The title, or `dc:title` without one. */
function readTitle(element: XmlElementNodeType): string {
    return decodeTitle(
        readText(element, "title") || readText(element, "dc:title"),
    );
}

/** One category for each subcategory, or one without. */
function readPodcastCategory(category: XmlElementNodeType): FeedCategoryType[] {
    const name = category.attributes["text"]?.trim();
    if (!name) return [];
    const subcategories = present(
        findChildren(category, "itunes:category").map(
            (child) => child.attributes["text"]?.trim() || undefined,
        ),
    );

    return subcategories.length === 0
        ? [{ name }]
        : subcategories.map((subcategory) => ({ name, subcategory }));
}

/** One `item`. */
function readItem(
    document: FeedDocumentType,
    item: XmlElementNodeType,
): FeedItemType {
    const guidElement = findChild(item, "guid");
    const guid =
        readText(item, "guid") || (item.attributes["rdf:about"]?.trim() ?? "");
    const isPermalink =
        guidElement !== undefined &&
        readIsPermaLink(guidElement) &&
        isFullHttpUrl(guid);
    const url =
        readAddress(document, item, readText(item, "link")) ??
        readLink(document, item, "alternate") ??
        (isPermalink ? guid : undefined);
    const attachments = readAttachments(document, item);
    const encoded = readMarkup(findChild(item, "content:encoded"));
    const description = readDescription(item);
    const summary = readMarkup(findChild(item, "itunes:summary"));
    const shortText = stripHtml(encoded ? description || summary : summary);

    return (
        compact<FeedItemType>({
            id: guid || url || attachments[0]?.url,
            url,
            commentsUrl: readAddress(
                document,
                item,
                readText(item, "comments"),
            ),
            title: readTitle(item),
            summary:
                shortText ||
                (encoded || description ? "" : readMediaDescription(item)),
            contentHtml: encoded || description,
            image: readImage(document, item, attachments),
            language: readText(item, "dc:language"),
            publishedAt:
                readDate(readText(item, "pubDate")) ??
                readDate(readText(item, "dc:date")),
            updatedAt: readDate(readText(item, "atom:updated")),
            authors: readAuthors(document, item, ["author"]),
            categories: readCategories(item),
            attachments,
            episode: readEpisode(document, item),
        }) ?? {}
    );
}

/** `false` only when `isPermaLink`, in any case, says so. */
function readIsPermaLink(guid: XmlElementNodeType): boolean {
    return !Object.entries(guid.attributes).some(
        ([name, value]) =>
            name.toLowerCase() === "ispermalink" &&
            value.toLowerCase() === "false",
    );
}

/** Enclosures and media, with `itunes:duration` on the one that plays. */
function readAttachments(
    document: FeedDocumentType,
    item: XmlElementNodeType,
): FeedAttachmentType[] {
    const enclosures = findChildren(item, "enclosure").map((enclosure) =>
        readAttachment({
            document,
            element: enclosure,
            url: enclosure.attributes["url"],
            size: enclosure.attributes["length"],
        }),
    );
    const attachments = mergeAttachments([
        ...present(enclosures),
        ...readMediaAttachments(document, item),
    ]);
    const duration = readDuration(readText(item, "itunes:duration"));
    const index = findDurationIndex(attachments);
    const played = attachments[index];
    if (played !== undefined && duration !== undefined) {
        attachments[index] = { ...played, durationInSeconds: duration };
    }

    return attachments;
}

/** The podcast fields of an item, if it has any. */
function readEpisode(
    document: FeedDocumentType,
    item: XmlElementNodeType,
): FeedEpisodeType | undefined {
    const type = readText(item, "itunes:episodeType").toLowerCase();
    const chapters = findChild(item, "podcast:chapters");

    return compact<FeedEpisodeType>({
        number: readPositiveInteger(readText(item, "itunes:episode")),
        season: readPositiveInteger(readText(item, "itunes:season")),
        type:
            type === "full" || type === "trailer" || type === "bonus"
                ? type
                : undefined,
        isExplicit: readFlag(readText(item, "itunes:explicit")),
        isBlocked: readYes(readText(item, "itunes:block")),
        chaptersUrl:
            chapters &&
            readAddress(document, chapters, chapters.attributes["url"]),
        transcripts: present(
            findChildren(item, "podcast:transcript").map((transcript) => {
                const { url, type: mimeType, language } = transcript.attributes;
                const address = readAddress(document, transcript, url);

                return address === undefined || !mimeType
                    ? undefined
                    : {
                          url: address,
                          mimeType,
                          ...(language ? { language } : {}),
                      };
            }),
        ),
    });
}
