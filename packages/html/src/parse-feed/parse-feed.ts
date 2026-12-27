import { parseJson } from "@sgx4u/json";
import { parseXml } from "@sgx4u/data-format";

import { readAtomFeed } from "./atom-reader.util.js";
import { repairXml } from "./feed-repair.util.js";
import { readJsonFeed } from "./json-reader.util.js";
import { readRssFeed } from "./rss-reader.util.js";
import { readFeedDocument } from "./xml-tree.util.js";
import { disallowedXmlCharacters } from "../constants/xml-characters.constant.js";
import type {
    ParseFeedArgumentsType,
    ParseFeedResultType,
} from "./parse-feed.type.js";

/** First elements that only a web page or its error message starts with. */
const htmlElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "html head body meta title link style script div span p br h1 h2 h3 center table pre b font iframe".split(
        " ",
    ),
);

/**
 * Reads an RSS, Atom or JSON Feed text into one shape, or says why it cannot.
 *
 * The format is detected from the content: RSS 0.9x and 2.0 (`rss`), RSS 1.0
 * and 0.90 (`rss1`), Atom 1.0 (`atom`) and JSON Feed 1.0 and 1.1 (`json`).
 * The call takes the text itself or one arguments object.
 *
 * Common faults of XML are repaired first: space before the document, HTML
 * names such as `&nbsp;`, a bare `&`, characters XML cannot hold and comments
 * with `--`. Namespaces are matched by their address, whatever prefix the feed
 * uses, and the usual prefixes are accepted when they are not declared. Broken
 * tags are not repaired.
 *
 * A field that is missing or cannot be read is left out, as are empty lists,
 * and the item stays. `title` is `""` and `items` is `[]` when there is none.
 * Attachments of one item with the same address are read as one, which keeps
 * the first value of each field.
 * Only a JSON Feed item without an `id` is dropped, as its specification asks.
 * Texts other than `contentHtml` are plain text. `contentHtml` is what the
 * feed holds: it is not sanitized, so pass it to {@link sanitizeHtml} before
 * you show it, and links inside it are not resolved.
 *
 * In RSS, `dc:title` and `dc:description` are read when `title` or
 * `description` is missing, and `atom:author` when no `author` or `dc:creator`
 * is there. `itunes:duration` is the duration of the first attachment that is
 * not a picture. The `media:description` of an item without a summary and
 * without content is its `summary`, as in a YouTube feed. The `image` of an
 * item is its `itunes:image`, `media:thumbnail` (also one inside a
 * `media:content`), first attached picture, or `media:content` with
 * `medium="image"` or an `image/` type, in that order.
 *
 * Addresses are resolved against `xml:base`, then `url`, then the link of the
 * feed. An absolute one is kept as written, and one that is not `http` or
 * `https` is left out, as is a relative one whose base is longer than 2,000
 * characters. An `id` can be any text. Dates are read in RFC 822 and in ISO
 * 8601 form with its hyphens and colons, also with spaces for the `T` and
 * before the zone, or an offset of hours alone; a date alone is midnight UTC,
 * and a time without a zone is left out.
 *
 * Nothing is fetched, and nothing a `<!DOCTYPE>` declares is expanded. There
 * is no size limit, so limit the download.
 *
 * @returns `success` with the `format` and the `feed`, or the `reason`:
 * `"html"` for a web page, `"malformed"` for XML or JSON that cannot be read
 * or is more than 500 elements deep, and `"notFeed"` for anything else.
 * @example
 * parseFeed('<rss version="2.0"><channel><title>News</title><item><title>R&D</title></item></channel></rss>');
 * // { success: true, format: "rss", feed: { title: "News", items: [{ title: "R&D" }] } }
 * @example
 * parseFeed("<!doctype html><title>Blog</title>");
 * // { success: false, reason: "html" }
 *
 * @see {@link formatRssFeed}
 * @see {@link formatAtomFeed}
 * @see {@link formatJsonFeed}
 */
export function parseFeed(
    input: string | ParseFeedArgumentsType,
): ParseFeedResultType {
    const { text, url }: ParseFeedArgumentsType =
        typeof input === "string" ? { text: input } : input;
    const source = text.replaceAll(disallowedXmlCharacters, "").trim();
    if (source.startsWith("{") || source.startsWith("[")) {
        return readJson(text.trim(), url);
    }
    if (!source.startsWith("<")) return { success: false, reason: "notFeed" };

    return readXml(source, url);
}

/** Reads a text that starts as JSON does. */
function readJson(text: string, url: string | undefined): ParseFeedResultType {
    const value = parseJson(text);
    if (value === undefined) return { success: false, reason: "malformed" };
    const feed = readJsonFeed(value, url);

    return feed === undefined
        ? { success: false, reason: "notFeed" }
        : { success: true, format: "json", feed };
}

/** Reads a text that starts as XML does. */
function readXml(source: string, url: string | undefined): ParseFeedResultType {
    if (isHtml(source)) return { success: false, reason: "html" };
    const root = parseXml(repairXml(source));
    if (root === undefined) return { success: false, reason: "malformed" };

    const document = readFeedDocument(root, url);
    if (document === undefined) return { success: false, reason: "notFeed" };
    if (document.root.name === "feed") {
        return { success: true, format: "atom", feed: readAtomFeed(document) };
    }
    const format = document.root.name === "rss" ? "rss" : "rss1";
    const feed = readRssFeed(document);

    return feed === undefined
        ? { success: false, reason: "notFeed" }
        : { success: true, format, feed };
}

/** Whether the first thing after the prolog belongs to a web page. */
function isHtml(source: string): boolean {
    const skipped = /\s+|<\?|<!--|<!doctype\s+(html)?|<([^\s/>!?]+)/iy;
    for (;;) {
        const match = skipped.exec(source);
        if (match === null) return false;
        const [found, doctype, name] = match;
        if (doctype !== undefined) return true;
        if (name !== undefined) return htmlElements.has(name.toLowerCase());
        if (found.startsWith("<")) {
            const mark = found === "<?" ? "?>" : found === "<!--" ? "-->" : ">";
            const end = source.indexOf(mark, skipped.lastIndex);
            if (end === -1) return false;
            skipped.lastIndex = end + mark.length;
        }
    }
}
