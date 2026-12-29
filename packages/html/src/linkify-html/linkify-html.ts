import { splitByLinks } from "@sgx4u/string";
import { escapeHtml } from "../escape-html/escape-html.js";
import { applyHtmlEdits } from "../utils/html-edits.util.js";
import type { HtmlEditType } from "../utils/html-edits.util.js";
import { readHtmlSegments } from "../utils/html-segments.util.js";
import type { HtmlSegmentType } from "../utils/html-segments.util.js";
import { writeLinkAttributes } from "../utils/link-attributes.util.js";
import type { LinkifyHtmlArgumentsType } from "./linkify-html.type.js";

/** Elements whose text gets no links. */
const unlinkedElements: ReadonlySet<string> = /* @__PURE__ */ new Set([
    "a",
    "button",
    "code",
    "pre",
]);

/** Elements no address runs into or out of, such as a footnote mark. */
const edgeElements: ReadonlySet<string> = /* @__PURE__ */ new Set(["a", "sup"]);

/**
 * Turns the bare web and email addresses in the text of HTML into links.
 *
 * The call takes the HTML or one arguments object. The addresses are those of
 * {@link linkifyText}: `splitByLinks` of `@sgx4u/string` finds them
 * in the decoded text, so `&amp;` in a query string is `&` in the link. Text
 * inside `a`, `button`, `code`, `pre`, `script`, `style`, `textarea`,
 * `select`, `title`, `template`, `noscript`, `svg`, `math` and the like gets
 * no link. An address ends where a `<sup>` or an `<a>` starts or ends, so a
 * footnote mark written against it is not part of it. An address that is not
 * written in one piece, such as one with `<wbr>`, `<b>` or a comment inside
 * it, stays unlinked.
 *
 * Only the `<a>` tags are added: the address stays as written and so does the
 * rest, existing links too. `target` and `rel` go on the added links alone.
 * This does not sanitize. Call {@link sanitizeHtml} first on HTML that is not
 * yours, as by default it removes `target` and `rel`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * linkifyHtml("<p>See www.a.com.</p>") // '<p>See <a href="https://www.a.com">www.a.com</a>.</p>'
 * linkifyHtml('<a href="/x">https://a.com</a> ada@a.com') // '<a href="/x">https://a.com</a> <a href="mailto:ada@a.com">ada@a.com</a>'
 * linkifyHtml({ html: "https://a.com/?x=1&amp;y=2", rel: "nofollow" }) // '<a href="https://a.com/?x=1&amp;y=2" rel="nofollow">https://a.com/?x=1&amp;y=2</a>'
 * linkifyHtml("<code>https://a.com</code>") // "<code>https://a.com</code>"
 * linkifyHtml("www.a.com<sup>2</sup>") // '<a href="https://www.a.com">www.a.com</a><sup>2</sup>'
 * @see {@link linkifyText} Makes HTML with links from plain text.
 * @see {@link replaceHtmlUrls} Changes the addresses of existing links.
 * @see {@link sanitizeHtml} Cleans HTML that is not yours.
 */
export function linkifyHtml(input: string | LinkifyHtmlArgumentsType): string {
    const { html, target, rel }: LinkifyHtmlArgumentsType =
        typeof input === "string" ? { html: input } : input;
    const attributes = writeLinkAttributes(target, rel);
    const edits: HtmlEditType[] = [];
    const segments = readHtmlSegments(html, unlinkedElements, edgeElements);
    for (const segment of segments) {
        collectLinks(segment, attributes, edits);
    }

    return applyHtmlEdits(html, edits);
}

/** Adds the tags of each address that is written in one run of text. */
function collectLinks(
    { text, characters }: HtmlSegmentType,
    attributes: string,
    edits: HtmlEditType[],
): void {
    let index = 0;
    for (const part of splitByLinks(text)) {
        const end = index + part.text.length;
        if (part.href !== undefined) {
            const first = characters[index]!;
            const last = characters[end - 1]!;
            // Runs are numbered in order, so equal ends mean one run.
            if (first.run !== -1 && first.run === last.run) {
                const open = `<a href="${escapeHtml(part.href)}"${attributes}>`;
                edits.push(
                    { start: first.start, end: first.start, text: open },
                    { start: last.end, end: last.end, text: "</a>" },
                );
            }
        }

        index = end;
    }
}
