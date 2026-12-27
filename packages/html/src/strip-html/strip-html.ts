import { hiddenElements } from "../constants/html-elements.constant.js";
import { parseHtml } from "../parse-html/parse-html.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { resolveBase } from "../utils/address.util.js";
import { readHtmlText } from "../utils/html-text.util.js";
import {
    collectLinks,
    readLinkAddress,
    readLinkText,
} from "../utils/link.util.js";
import { getUrlScheme } from "../get-url-scheme/get-url-scheme.js";
import type { StripHtmlArgumentsType } from "./strip-html.type.js";

/**
 * Returns the readable text of HTML.
 *
 * Tags and comments are removed, the content of `script`, `style`, `template`,
 * `noscript`, `title`, `iframe`, `noembed`, `noframes` and `svg` goes with
 * them, and character references are decoded. A block element, a `br` or an
 * `option` starts a new line, table cells are separated by a space, and other
 * whitespace collapses to one space. A no-break space such as `&nbsp;` becomes
 * a plain space. Empty lines are removed. The text of a `pre` keeps its
 * indentation, spaces and empty lines, apart from empty lines at its start and
 * whitespace at its end. The result is plain text: escape it before it goes
 * back into a page.
 *
 * The call takes the HTML or one arguments object. With `includeLinks`, the
 * address of each `<a>` follows its text in round brackets, as the plain text
 * part of an email needs it; a link around blocks has it after its last text.
 * A link without text gives the `alt` of its pictures with the address, or the
 * address alone. The address is written once when the text is that address,
 * also a `mailto:` or `tel:` one without the scheme. An empty `href`, one that
 * starts with `#`, a `javascript:` one and one that cannot be read as a URL
 * add nothing, and neither does an `<area>`. With `baseUrl` the addresses are
 * absolute, resolved as {@link extractHtmlLinks} resolves them, `<base href>`
 * included; without it they stay as written, apart from surrounding
 * whitespace, tabs, line breaks and runs of spaces, which become one. Long
 * lines are not wrapped. Nothing
 * throws.
 *
 * @example
 * stripHtml("<h1>Hi</h1><p>Fish &amp; <b>chips</b></p>") // "Hi\nFish & chips"
 * stripHtml("a<br>b<script>x()</script>") // "a\nb"
 * stripHtml("<pre>if x:\n    y()</pre>") // "if x:\n    y()"
 * stripHtml({ html: '<a href="https://a.com/r">Reset password</a>', includeLinks: true }) // "Reset password (https://a.com/r)"
 * stripHtml({ html: '<a href="mailto:help@a.com">help@a.com</a> or <a href="/faq">FAQ</a>', includeLinks: true, baseUrl: "https://a.com" }) // "help@a.com or FAQ (https://a.com/faq)"
 * @see {@link extractHtmlLinks} Returns the links as a list.
 * @see {@link extractHtmlTables} Returns the cells of each table.
 * @see {@link sanitizeHtml} Keeps the safe part of the HTML.
 * @see {@link truncateHtml} Shortens HTML and keeps its formatting.
 */
export function stripHtml(input: string | StripHtmlArgumentsType): string {
    const { html, includeLinks, baseUrl }: StripHtmlArgumentsType =
        typeof input === "string" ? { html: input } : input;
    const nodes = parseHtml(html);
    if (includeLinks !== true) return readHtmlText(nodes);

    return readTextWithLinks(nodes, baseUrl);
}

/** The readable text with the address of each link after its text. */
function readTextWithLinks(
    nodes: readonly HtmlNodeType[],
    baseUrl: string | undefined,
): string {
    const base = resolveBase(collectLinks(nodes).baseHref, baseUrl);

    return readHtmlText(nodes, hiddenElements, (link, hasText) =>
        writeLinkNote(link, hasText, base),
    );
}

/** What a link adds after its text, or `""` when it adds nothing. */
function writeLinkNote(
    link: HtmlElementNodeType,
    hasText: boolean,
    base: string | undefined,
): string {
    // As a URL parser does, tabs and line breaks in an address are dropped.
    const href = link.attributes.href?.replaceAll(/[\t\n\r]/g, "").trim();
    if (href === undefined || href.startsWith("#")) return "";
    if (getUrlScheme(href) === "javascript") return "";
    const url = readLinkAddress(href, base);
    if (url === undefined) return "";

    const text = readLinkText(link);
    const isAddress = [href, url].some(
        (address) =>
            text === address ||
            text === address.replace(/^(?:mailto|tel):/i, ""),
    );
    if (hasText) return isAddress ? "" : ` (${url})`;
    // Spaces on both sides keep it apart from the text around the picture.
    if (text === "") return ` ${url} `;

    return isAddress ? ` ${text} ` : ` ${text} (${url}) `;
}
