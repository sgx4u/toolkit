import { locateMarkdownLinks } from "../utils/markdown-links.util.js";
import type { MarkdownLinkType } from "./extract-markdown-links.type.js";

/**
 * Returns the links and images of a Markdown document, in document order.
 *
 * Each result is `{ kind, text, url, title }`. Inline links and images,
 * reference links and images, and the autolinks `<https://...>` and
 * `<user@example.com>` are read. A bare address such as `https://example.com`,
 * which GitHub turns into a link, is not. The blocks are those CommonMark
 * reads, also in quotes and list items, and each cell of a table is read on its
 * own. Code, HTML tags, blocks and comments, and YAML or TOML front matter are
 * skipped, as {@link extractHeadings} does. Empty text returns `[]`. Nothing
 * throws and no input is mutated.
 *
 * A link cannot contain a link: in `[foo [bar](/inner)](/outer)` only the inner
 * one is kept. An image may contain a link, and a link may contain an image.
 * Backslash escapes and character references in `text`, `url` and `title` are
 * decoded, and inline marks such as `**` stay in `text`. A link may span the
 * lines of a paragraph: `text` keeps the line break, without the backslash or
 * the spaces of a hard one. A `url` is not normalized, so `foo\bar` and a path
 * outside ASCII stay, except that a space is written `%20`.
 *
 * Reference labels match without case, with whitespace collapsed, and the first
 * of two equal definitions wins. A definition may span lines and cannot
 * interrupt a paragraph. One whose label starts with `^` is a footnote of
 * GitHub and is not read. When the address after `](` is not valid, the text
 * is still tried as a reference.
 *
 * Three limits keep a hostile document from growing the result. An address with
 * parentheses nested more than 32 deep is no link. A link or image that holds
 * others more than 32 levels deep is not read, nor is anything around it; the
 * inner 32 levels are returned. Once the addresses and titles of reference links
 * that use a definition again add up to more characters than the document has,
 * and more than 100,000, a further one that no longer fits is left out. The
 * first link of each definition is kept.
 *
 * @example
 * extractMarkdownLinks("[docs](https://example.com)")
 * // [{ kind: "link", text: "docs", url: "https://example.com", title: undefined }]
 * extractMarkdownLinks("![logo](/logo.png \"Logo\")")
 * // [{ kind: "image", text: "logo", url: "/logo.png", title: "Logo" }]
 * extractMarkdownLinks("`[no](https://example.com)`") // []
 * @see {@link extractHeadings} Returns the headings of a Markdown document.
 * @see {@link stripMarkdown} Returns the plain text of a Markdown document.
 * @see {@link replaceMarkdownLinks} Changes the addresses of the same links.
 */
export function extractMarkdownLinks(markdown: string): MarkdownLinkType[] {
    return locateMarkdownLinks(markdown).map(({ link }) => link);
}
