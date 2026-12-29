import {
    compact,
    findImageAttachment,
    mergeAttachments,
    present,
    readDate,
} from "./feed-values.util.js";
import { resolveFeedAddress } from "./xml-tree.util.js";
import { isFullHttpUrl } from "../utils/http-url.util.js";
import type { JsonObjectType } from "../types/json-object.type.js";
import type {
    FeedAttachmentType,
    FeedAuthorType,
    FeedItemType,
    FeedType,
} from "../types/feed.type.js";

/** How an address of the document is resolved. */
type ResolveType = (value: unknown) => string | undefined;

/**
 * Reads JSON Feed 1.0 and 1.1, or gives `undefined` for JSON that does not say
 * it is one. A field of the wrong type is ignored.
 */
export function readJsonFeed(
    value: unknown,
    url: string | undefined,
): FeedType | undefined {
    const feed = readObject(value);
    if (
        !/^https?:\/\/(?:www\.)?jsonfeed\.org\/version\//i.test(
            readString(feed["version"]),
        )
    ) {
        return undefined;
    }

    const base = url !== undefined && isFullHttpUrl(url) ? url : undefined;
    const page = resolveFeedAddress(readString(feed["home_page_url"]), base);
    const resolve: ResolveType = (address) =>
        resolveFeedAddress(readString(address), base ?? page);

    return {
        ...compact<Omit<FeedType, "title" | "items">>({
            url: page,
            feedUrl: resolve(feed["feed_url"]),
            nextUrl: resolve(feed["next_url"]),
            hubUrls: present(
                readList(feed["hubs"])
                    .map(readObject)
                    .filter(
                        (hub) =>
                            readString(hub["type"]).toLowerCase() === "websub",
                    )
                    .map((hub) => resolve(hub["url"])),
            ),
            description: readString(feed["description"]),
            language: readString(feed["language"]),
            image: resolve(feed["icon"]),
            icon: resolve(feed["favicon"]),
            authors: readAuthors(feed, resolve),
            podcast:
                feed["expired"] === true ? { isComplete: true } : undefined,
        }),
        title: readString(feed["title"]),
        items: present(
            readList(feed["items"]).map((item) =>
                readItem(readObject(item), resolve),
            ),
        ),
    };
}

/** The value as an object, empty when it is not one. */
function readObject(value: unknown): JsonObjectType {
    return value !== null && typeof value === "object" && !Array.isArray(value)
        ? (value as JsonObjectType)
        : {};
}

/** The value as a text, `""` when it is not one. */
function readString(value: unknown): string {
    return typeof value === "string" ? value : "";
}

/** The value as a list, empty when it is not one. */
function readList(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

/** `authors`, or the single `author` of version 1.0. */
function readAuthors(
    owner: JsonObjectType,
    resolve: ResolveType,
): FeedAuthorType[] {
    const authors = Array.isArray(owner["authors"])
        ? owner["authors"]
        : [owner["author"]];

    return present(
        authors.map((value) => {
            const author = readObject(value);
            const url = readString(author["url"]);
            const isEmail = /^mailto:/i.test(url);

            return compact<FeedAuthorType>({
                name: readString(author["name"]),
                email: isEmail ? url.slice(7) : "",
                url: isEmail ? undefined : resolve(url),
                avatar: resolve(author["avatar"]),
            });
        }),
    );
}

/** One item, or nothing when it has no id, as the specification asks. */
function readItem(
    item: JsonObjectType,
    resolve: ResolveType,
): FeedItemType | undefined {
    const id = Number.isFinite(item["id"])
        ? String(item["id"])
        : readString(item["id"]);
    if (id === "") return undefined;
    const attachments = mergeAttachments(
        present(
            readList(item["attachments"]).map((value) =>
                readFile(readObject(value), resolve),
            ),
        ),
    );

    return compact<FeedItemType>({
        id,
        url: resolve(item["url"]),
        externalUrl: resolve(item["external_url"]),
        title: readString(item["title"]),
        summary: readString(item["summary"]),
        contentText: readString(item["content_text"]),
        contentHtml: readString(item["content_html"]),
        image: resolve(item["image"]) ?? findImageAttachment(attachments),
        language: readString(item["language"]),
        publishedAt: readDate(readString(item["date_published"])),
        updatedAt: readDate(readString(item["date_modified"])),
        authors: readAuthors(item, resolve),
        categories: readList(item["tags"])
            .map(readString)
            .filter((tag) => tag !== ""),
        attachments,
    });
}

/** One attachment, or nothing without a usable address. */
function readFile(
    attachment: JsonObjectType,
    resolve: ResolveType,
): FeedAttachmentType | undefined {
    const url = resolve(attachment["url"]);
    if (url === undefined) return undefined;
    const size = attachment["size_in_bytes"];
    const duration = attachment["duration_in_seconds"];

    return compact<FeedAttachmentType>({
        url,
        mimeType: readString(attachment["mime_type"]),
        title: readString(attachment["title"]),
        sizeInBytes:
            Number.isSafeInteger(size) && (size as number) > 0
                ? (size as number)
                : undefined,
        durationInSeconds:
            Number.isFinite(duration) && (duration as number) >= 0
                ? (duration as number)
                : undefined,
    });
}
