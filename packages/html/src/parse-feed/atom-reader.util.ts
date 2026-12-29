import { stringifyHtml } from "../stringify-html/stringify-html.js";
import { stripHtml } from "../strip-html/strip-html.js";
import { getXmlText } from "@sgx4u/data-format";
import type { XmlElementNodeType } from "@sgx4u/data-format";
import {
    compact,
    mergeAttachments,
    present,
    readDate,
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
    useChannelLink,
} from "./xml-tree.util.js";
import type { FeedDocumentType } from "./xml-tree.util.js";
import type {
    FeedAuthorType,
    FeedItemType,
    FeedType,
} from "../types/feed.type.js";

/** A `link` element with its relation in the short form. */
type LinkType = {
    element: XmlElementNodeType;
    relation: string;
    url: string;
};

/** Reads Atom 1.0. */
export function readAtomFeed(document: FeedDocumentType): FeedType {
    const { root } = document;
    const url = findPage(readLinks(document, root), "alternate");
    useChannelLink(document, url);
    // Read again: without `url`, relative ones resolve against the page.
    const links = readLinks(document, root);
    const logo = findChild(root, "logo");
    const icon = findChild(root, "icon");

    return {
        ...compact<Omit<FeedType, "title" | "items">>({
            id: readText(root, "id"),
            url,
            feedUrl: findPage(links, "self"),
            nextUrl: findPage(links, "next"),
            hubUrls: links
                .filter((link) => link.relation === "hub")
                .map((link) => link.url),
            description: readPlain(findChild(root, "subtitle")),
            language: root.attributes["xml:lang"],
            copyright: readPlain(findChild(root, "rights")),
            generator: readText(root, "generator"),
            image: logo && readAddress(document, logo, getXmlText(logo)),
            icon: icon && readAddress(document, icon, getXmlText(icon)),
            updatedAt: readDate(readText(root, "updated")),
            authors: readAtomAuthors(document, root),
            categories: readCategories(root),
        }),
        title: readPlain(findChild(root, "title")),
        items: findChildren(root, "entry").map((entry) =>
            readEntry(document, entry),
        ),
    };
}

/** The links that have a usable address. */
function readLinks(
    document: FeedDocumentType,
    element: XmlElementNodeType,
): LinkType[] {
    return present(
        findChildren(element, "link").map((link) => {
            const url = readAddress(document, link, link.attributes["href"]);
            const relation = (link.attributes["rel"] ?? "alternate")
                .toLowerCase()
                .replace("http://www.iana.org/assignments/relation/", "");

            return url === undefined
                ? undefined
                : { element: link, relation, url };
        }),
    );
}

/** The link of a relation, a web page before another type. */
function findPage(links: LinkType[], relation: string): string | undefined {
    const matches = links.filter((link) => link.relation === relation);
    const page = matches.find(
        ({ element }) =>
            (element.attributes["type"] ?? "text/html") === "text/html",
    );

    return (page ?? matches[0])?.url;
}

/** A title, summary or notice as plain text. */
function readPlain(element: XmlElementNodeType | undefined): string {
    if (element === undefined) return "";
    const kind = readKind(element);
    if (kind === undefined) return "";
    if (kind === "xhtml") return stripHtml(readXhtml(element));

    return kind === "html"
        ? stripHtml(readMarkup(element))
        : getXmlText(element).trim();
}

/** What the `type` of a text or content element says it holds. */
function readKind(
    element: XmlElementNodeType,
): "text" | "html" | "xhtml" | undefined {
    const type = (element.attributes["type"] ?? "").toLowerCase();
    if (type === "" || type === "text" || type === "text/plain") return "text";
    if (type === "html" || type === "text/html") return "html";

    return type === "xhtml" || type === "application/xhtml+xml"
        ? "xhtml"
        : undefined;
}

/** The HTML of XHTML content, without the `div` that wraps it. */
function readXhtml(element: XmlElementNodeType): string {
    const elements = element.children.filter(
        (child) => child.type === "element",
    );
    const [first] = elements;
    const wrapper =
        elements.length === 1 && first?.name === "div" ? first : element;

    return stringifyHtml(wrapper.children).trim();
}

/**
 * The `author` elements, with their name, email and page. `prefix` is `atom:`
 * in a document that is not Atom.
 */
export function readAtomAuthors(
    document: FeedDocumentType,
    element: XmlElementNodeType,
    prefix = "",
): FeedAuthorType[] {
    return present(
        findChildren(element, `${prefix}author`).map((author) =>
            compact<FeedAuthorType>({
                name: readText(author, `${prefix}name`),
                email: readText(author, `${prefix}email`),
                url: readAddress(
                    document,
                    author,
                    readText(author, `${prefix}uri`),
                ),
            }),
        ),
    );
}

/** The `term` of each category. */
function readCategories(element: XmlElementNodeType): string[] {
    return present(
        findChildren(element, "category").map(
            (category) => category.attributes["term"]?.trim() || undefined,
        ),
    );
}

/** One `entry`. */
function readEntry(
    document: FeedDocumentType,
    entry: XmlElementNodeType,
): FeedItemType {
    const links = readLinks(document, entry);
    const url = findPage(links, "alternate");
    const enclosures = links
        .filter((link) => link.relation === "enclosure")
        .map(({ element }) =>
            readAttachment({
                document,
                element,
                url: element.attributes["href"],
                size: element.attributes["length"],
            }),
        );
    const attachments = mergeAttachments([
        ...present(enclosures),
        ...readMediaAttachments(document, entry),
    ]);

    const content = readContent(findChild(entry, "content"));
    const summary = readPlain(findChild(entry, "summary"));

    return (
        compact<FeedItemType>({
            id: readText(entry, "id") || url || attachments[0]?.url,
            url,
            commentsUrl: findPage(links, "replies"),
            title: readPlain(findChild(entry, "title")),
            summary:
                summary ||
                (content.contentText || content.contentHtml
                    ? ""
                    : readMediaDescription(entry)),
            ...content,
            image: readImage(document, entry, attachments),
            language: entry.attributes["xml:lang"],
            publishedAt: readDate(readText(entry, "published")),
            updatedAt: readDate(readText(entry, "updated")),
            authors: readAtomAuthors(document, entry),
            categories: readCategories(entry),
            attachments,
        }) ?? {}
    );
}

/** The content as text or HTML. Other types and content elsewhere are left. */
function readContent(
    content: XmlElementNodeType | undefined,
): Pick<FeedItemType, "contentText" | "contentHtml"> {
    if (content === undefined || content.attributes["src"] !== undefined) {
        return {};
    }

    const kind = readKind(content);
    if (kind === "text") return { contentText: getXmlText(content).trim() };
    if (kind === "html") return { contentHtml: readMarkup(content) };

    return kind === "xhtml" ? { contentHtml: readXhtml(content) } : {};
}
