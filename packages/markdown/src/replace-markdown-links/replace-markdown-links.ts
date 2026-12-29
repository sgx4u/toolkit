import { locateMarkdownLinks } from "../utils/markdown-links.util.js";
import type { LocatedMarkdownLinkType } from "../utils/markdown-links.util.js";
import { encodeUnpairedParentheses } from "../utils/address.util.js";
import { applyEdits } from "../utils/markdown-source.util.js";
import type { EditType } from "../utils/markdown-source.util.js";
import { readAutolink } from "../utils/inline-tokens.util.js";
import type { ReplaceMarkdownLinksArgumentsType } from "./replace-markdown-links.type.js";

/** An address CommonMark reads between `<` and `>` as a link. */
const autolinkAddressExpression = /^[a-z][a-z\d+.-]{1,31}:[^\s<>|]*$/i;

/**
 * Changes the addresses of the links and images of a Markdown document.
 *
 * The links are those {@link extractMarkdownLinks} returns, and `replace` gets
 * each one in that order and returns its address. Only the addresses it
 * changes are rewritten; every other character stays. A return of `undefined`,
 * or of the address as it was, keeps the text as written. A reference link is
 * changed in its definition, so `replace` is called once for each definition
 * in use, with the first link that uses it. Characters that would end an
 * address early, such as a space or an unpaired parenthesis, are
 * percent-encoded, and so are `|`, which would split a table cell, and a
 * backtick. An autolink that can no longer be written as `<...>`,
 * such as one given a relative address, becomes `[text](address)`, and a `!`
 * in front of it is escaped; after a `]` or `]:` on its line, an empty
 * comment `<!---->` keeps the two apart, so a reference link before it stays
 * one and the line does not become a link definition. In the text of another
 * link it stays as written instead, since a link cannot hold a link. An error
 * from `replace` is passed on.
 *
 * @example
 * replaceMarkdownLinks({
 *     markdown: "[guide](docs/a.md) and `[b](docs/b.md)`",
 *     replace: ({ url }) => `https://example.com/${url}`,
 * })
 * // "[guide](https://example.com/docs/a.md) and `[b](docs/b.md)`"
 * replaceMarkdownLinks({
 *     markdown: "![logo][l]\n\n[l]: /logo.png",
 *     replace: ({ kind }) => (kind === "image" ? "/cdn/logo.png" : undefined),
 * })
 * // "![logo][l]\n\n[l]: /cdn/logo.png"
 * @see {@link extractMarkdownLinks} Returns the links and images of Markdown.
 */
export function replaceMarkdownLinks({
    markdown,
    replace,
}: ReplaceMarkdownLinksArgumentsType): string {
    const seen = new Set<number>();
    const edits: EditType[] = [];
    for (const located of locateMarkdownLinks(markdown)) {
        const { link, place } = located;
        if (seen.has(place.start)) continue;
        seen.add(place.start);
        const { url: previous } = link;
        const url = replace({ ...link });
        if (url === undefined || url === previous) continue;
        edits.push(writeEdit(markdown, located, url));
    }

    return applyEdits(markdown, edits);
}

/** The part of the document to rewrite for a link, and its new text. */
function writeEdit(
    markdown: string,
    { link, place }: LocatedMarkdownLinkType,
    url: string,
): EditType {
    const { isAutolink, start, end, isInLink } = place;
    if (!isAutolink) {
        const isAngled = markdown.charAt(start) === "<";
        return { start, end, text: writeAddress(url, isAngled) };
    }

    const isEmail = link.url === `mailto:${link.text}`;
    const address =
        isEmail && url.startsWith("mailto:") ? url.slice(7) : undefined;
    const written = `<${address ?? ""}>`;
    // A `|` would split the cell of a table.
    if (readAutolink(written, 0)?.url === url && !written.includes("|")) {
        return { start, end, text: written };
    }

    const bracketed = url.replaceAll(/[|`]/g, encodeURIComponent);
    // An email address that no autolink can show keeps its old text instead.
    if (address === undefined && autolinkAddressExpression.test(bracketed)) {
        return { start, end, text: `<${bracketed}>` };
    }
    // A link cannot hold a link, so there the autolink stays as written.
    if (isInLink) return { start, end, text: markdown.slice(start, end) };
    const label = link.text.replaceAll(/[\\`*_[\]<&|]/g, "\\$&");
    const inline = `[${label}](${writeAddress(url, false)})`;
    const before = markdown.slice(Math.max(0, start - 100), start);
    // A `!` in front would make the link an image.
    if (/(?<!\\)(?:\\\\)*!$/.test(before)) {
        return { start: start - 1, end, text: `\\!${inline}` };
    }

    // After a `]` the label would be read as that of a reference link, and
    // after a `]:` the whole link could be the address of a definition.
    const gap = /\](?::[ \t]*)?$/.test(before) ? "<!---->" : "";

    return { start, end, text: `${gap}${inline}` };
}

/** An address as a link holds it, between `<` and `>` when it was. */
function writeAddress(url: string, isAngled: boolean): string {
    // A backslash and an entity would be decoded when the link is read. A
    // `|` would split a table cell, and a backtick could start a code span.
    const safe = url
        .replaceAll("\\", "%5C")
        .replaceAll(/&(?=#?[a-z\d]+;)/gi, "&amp;");
    if (isAngled || safe === "") {
        return `<${safe.replaceAll(/[<>|`\r\n]/g, encodeURIComponent)}>`;
    }

    const bare = safe.replaceAll(/[\p{Cc} <>|`]/gu, encodeURIComponent);

    return encodeUnpairedParentheses(bare);
}
