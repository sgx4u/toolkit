import { parseHtml } from "../parse-html/parse-html.js";
import { resolveBase } from "../utils/address.util.js";
import {
    collectLinks,
    readLinkAddress,
    readLinkText,
} from "../utils/link.util.js";
import type {
    ExtractHtmlLinksArgumentsType,
    HtmlLinkType,
} from "./extract-html-links.type.js";

/**
 * Returns the links of HTML with their text, as a crawler or a link checker
 * needs them.
 *
 * The call takes the HTML or one arguments object. A link is an `<a>` or an
 * `<area>` with an `href`, and they come in document order, one for each
 * element, so an address can repeat. Those in comments, `template`, `script`,
 * `noscript` and `textarea` are not read. As in a browser, an `<a>` that is
 * still open ends where the next one starts.
 *
 * `text` is what {@link stripHtml} gives for the content, on one line. A link
 * without text takes the `alt` of its pictures, and an `<area>` its own `alt`.
 * The text of a link inside another, as a table allows, is not part of the
 * outer one.
 *
 * With `baseUrl`, `url` is the absolute address, resolved against it and
 * against the `<base href>` of the page when there is one of at most 2,000
 * characters. Without it, or when `baseUrl` is not a URL, an address stays as
 * written, apart from decoded references and surrounding whitespace. An empty
 * `href` is left out, and so is one that cannot be read as a URL, such as
 * `http://[bad`. Every scheme stays, also `mailto:`, `tel:` and `javascript:`,
 * and so does `#top`: keep those you want before you follow or show a link.
 * Nothing throws.
 *
 * @example
 * extractHtmlLinks('<a href="/a" rel="nofollow">Read <b>more</b></a>') // [{ url: "/a", text: "Read more", rel: ["nofollow"] }]
 * extractHtmlLinks({ html: '<a href="b"><img src="i.png" alt="Home"></a>', baseUrl: "https://a.com/docs/" }) // [{ url: "https://a.com/docs/b", text: "Home", rel: [] }]
 * extractHtmlLinks({ html: '<a href="/a">A</a><a href="mailto:x@a.com">Mail</a>', baseUrl: "https://a.com" }).filter(({ url }) => /^https?:/.test(url)) // [{ url: "https://a.com/a", text: "A", rel: [] }]
 * @see {@link replaceHtmlUrls} Changes the addresses, pictures and forms too.
 * @see {@link extractHtmlMetadata} Reads the title and other page details.
 * @see {@link findHtmlElements} Finds other elements.
 */
export function extractHtmlLinks(
    input: string | ExtractHtmlLinksArgumentsType,
): HtmlLinkType[] {
    const { html, baseUrl }: ExtractHtmlLinksArgumentsType =
        typeof input === "string" ? { html: input } : input;
    const found = collectLinks(parseHtml(html));
    const base = resolveBase(found.baseHref, baseUrl);

    const links: HtmlLinkType[] = [];
    for (const element of found.links) {
        const url = readLinkAddress(element.attributes.href!.trim(), base);
        if (url === undefined) continue;
        links.push({
            url,
            text: readLinkText(element),
            rel: readRel(element.attributes.rel),
        });
    }

    return links;
}

/** The words of a `rel` value. */
function readRel(rel: string | undefined): string[] {
    const words = (rel ?? "").toLowerCase().split(/[\t\n\f\r ]+/);

    return [...new Set(words.filter((word) => word !== ""))];
}
