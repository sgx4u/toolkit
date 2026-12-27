import { stripHtml } from "../strip-html/strip-html.js";
import { getXmlText } from "@sgx4u/data-format";
import type { XmlElementNodeType } from "@sgx4u/data-format";

import {
    compact,
    findImageAttachment,
    present,
    readPositiveInteger,
} from "./feed-values.util.js";
import {
    findChild,
    findChildren,
    readAddress,
    readMarkup,
} from "./xml-tree.util.js";
import type { FeedDocumentType } from "./xml-tree.util.js";
import type { FeedAttachmentType } from "../types/feed.type.js";

/** The audio and video of the `media:content` of an item. */
export function readMediaAttachments(
    document: FeedDocumentType,
    item: XmlElementNodeType,
): FeedAttachmentType[] {
    const contents = withGroups(item, "media:content").filter(
        ({ attributes }) =>
            /^(?:audio|video)$/i.test(attributes["medium"] ?? "") ||
            /^(?:audio|video)\//i.test(attributes["type"] ?? ""),
    );

    return present(
        contents.map((content) =>
            readAttachment({
                document,
                element: content,
                url: content.attributes["url"],
                size: content.attributes["fileSize"],
                duration: content.attributes["duration"],
            }),
        ),
    );
}

/** An attachment from an element with a `type`, or nothing without an address. */
export function readAttachment({
    document,
    element,
    url,
    size,
    duration,
}: {
    document: FeedDocumentType;
    element: XmlElementNodeType;
    url: string | undefined;
    size: string | undefined;
    duration?: string | undefined;
}): FeedAttachmentType | undefined {
    const address = readAddress(document, element, url);
    if (address === undefined) return undefined;

    return compact<FeedAttachmentType>({
        url: address,
        mimeType: element.attributes["type"],
        title: element.attributes["title"],
        sizeInBytes: readPositiveInteger(size),
        durationInSeconds: readPositiveInteger(duration),
    });
}

/**
 * `itunes:image`, then `media:thumbnail`, then the first picture attached,
 * then the first `media:content` that is an image.
 */
export function readImage(
    document: FeedDocumentType,
    item: XmlElementNodeType,
    attachments: FeedAttachmentType[],
): string | undefined {
    const itunes = findChild(item, "itunes:image");

    return (
        (itunes && readAddress(document, itunes, itunes.attributes["href"])) ??
        readThumbnail(document, item) ??
        findImageAttachment(attachments) ??
        readMediaImage(document, item)
    );
}

/** The `media:description` of an item as plain text, or `""`. */
export function readMediaDescription(item: XmlElementNodeType): string {
    const [description] = withGroups(item, "media:description");
    if (description === undefined) return "";

    return description.attributes["type"]?.toLowerCase() === "html"
        ? stripHtml(readMarkup(description))
        : getXmlText(description).trim();
}

/** The `media:thumbnail` of the item, else one inside a `media:content`. */
function readThumbnail(
    document: FeedDocumentType,
    item: XmlElementNodeType,
): string | undefined {
    return readFirstUrl(document, [
        ...withGroups(item, "media:thumbnail"),
        ...withGroups(item, "media:content").flatMap((content) =>
            findChildren(content, "media:thumbnail"),
        ),
    ]);
}

/** The address of a `media:content` whose medium or type says it is a picture. */
function readMediaImage(
    document: FeedDocumentType,
    item: XmlElementNodeType,
): string | undefined {
    return readFirstUrl(
        document,
        withGroups(item, "media:content").filter(
            ({ attributes }) =>
                attributes["medium"]?.toLowerCase() === "image" ||
                /^image\//i.test(attributes["type"] ?? ""),
        ),
    );
}

/** The first usable `url` of these elements. */
function readFirstUrl(
    document: FeedDocumentType,
    elements: XmlElementNodeType[],
): string | undefined {
    const [url] = present(
        elements.map((element) =>
            readAddress(document, element, element.attributes["url"]),
        ),
    );

    return url;
}

/** The children of this name, in the item and in its `media:group`. */
function withGroups(
    item: XmlElementNodeType,
    name: string,
): XmlElementNodeType[] {
    return [item, ...findChildren(item, "media:group")].flatMap((parent) =>
        findChildren(parent, name),
    );
}
