import {
    rawTextElements,
    voidElements,
} from "../constants/html-elements.constant.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { escapeTreeText } from "../utils/escape-text.util.js";

/**
 * Writes a parsed tree back as HTML.
 *
 * Text and attribute values are escaped, a carriage return in them as `&#13;`
 * so it is read back as one, values are written in double quotes, and every
 * element has an end tag except the void ones such as `br` and `img`, whose
 * children are not written, and `plaintext`, which nothing can end, so that a
 * browser shows what follows it as text. The content of `script`, `style` and
 * the other raw text elements is written as it is, apart from an end tag of
 * that element inside it, which is written as `<\/script` so it cannot end the
 * element. A comment that would end early has a space put into it. An element
 * or attribute name that cannot be written, such as one with a space or `>`, is
 * left out, and the content of such an element stays. `[]` gives `""`.
 *
 * This does not sanitize: scripts and event attributes are written back. Pass
 * the result to {@link sanitizeHtml} when the HTML is not yours. The result
 * is not the source text: names are in lowercase, a doctype is not in the
 * tree, and references may be spelled differently.
 *
 * @example
 * stringifyHtml(parseHtml("<p>a<br>b")) // "<p>a<br>b</p>"
 * stringifyHtml([{ type: "element", name: "a", attributes: { href: "/?a&b" }, children: [{ type: "text", text: "<go>" }] }]) // '<a href="/?a&amp;b">&lt;go&gt;</a>'
 * @see {@link parseHtml} Makes the tree.
 * @see {@link sanitizeHtml} Removes what is not on an allowlist.
 * @see {@link findHtmlElements} Finds the elements to change.
 */
export function stringifyHtml(nodes: readonly HtmlNodeType[]): string {
    let output = "";
    for (const node of nodes) {
        if (node.type === "text") output += escapeTreeText(node.text);
        else if (node.type === "comment") output += writeComment(node.text);
        else output += writeElement(node);
    }

    return output;
}

/** Writes a comment whose text cannot end it early. */
function writeComment(text: string): string {
    const safe = text.replaceAll(/--(?=!?>)/g, "-- ");

    return `<!--${/^-?>/.test(safe) ? " " : ""}${safe}-->`;
}

/** Writes one element with its attributes and content. */
function writeElement({
    name,
    attributes,
    children,
}: HtmlElementNodeType): string {
    if (!/^[a-z][^\t\n\f\r />]*$/i.test(name)) return stringifyHtml(children);

    const start = `<${name}${writeAttributes(attributes)}>`;
    const lowercaseName = name.toLowerCase();
    if (voidElements.has(lowercaseName)) return start;

    const isRaw =
        rawTextElements.has(lowercaseName) &&
        !/^(?:textarea|title)$/.test(lowercaseName);
    const content = isRaw
        ? writeRawText(lowercaseName, children)
        : stringifyHtml(children);
    // The parser drops one line break after these, so one is added.
    const isShifted =
        /^(?:textarea|pre)$/.test(lowercaseName) && content.startsWith("\n");
    // Everything after `<plaintext>` is its text, so it has no end tag.
    const end = lowercaseName === "plaintext" ? "" : `</${name}>`;

    return `${start}${isShifted ? "\n" : ""}${content}${end}`;
}

/** Writes the attributes, each with a space before it. */
function writeAttributes(attributes: Readonly<Record<string, string>>): string {
    let output = "";
    for (const [name, value] of Object.entries(attributes)) {
        if (!/^[^\t\n\f\r />][^\t\n\f\r />=]*$/.test(name)) continue;
        output += ` ${name}="${escapeTreeText(value)}"`;
    }

    return output;
}

/** Writes the unescaped content of a raw text element. */
function writeRawText(name: string, children: readonly HtmlNodeType[]): string {
    let text = "";
    for (const child of children) {
        if (child.type === "text") text += child.text;
    }

    if (name === "plaintext") return text;

    return text.replaceAll(
        new RegExp(`</(?=${name}[\\t\\n\\f\\r />])`, "gi"),
        "<\\/",
    );
}
