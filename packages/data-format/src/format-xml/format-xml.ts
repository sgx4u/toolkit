import { maximumDepth } from "../constants/depth.constant.js";
import type {
    XmlElementNodeType,
    XmlNodeType,
} from "../parse-xml/parse-xml.type.js";
import {
    describeCodeUnit,
    isSpacePreserved,
    readXmlName,
    searchDisallowedXmlCharacter,
} from "../utils/xml.util.js";
import type { FormatXmlArgumentsType } from "./format-xml.type.js";

/** The characters written as a reference, some of them only in attributes. */
const references: Readonly<Record<string, string>> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "\t": "&#9;",
    "\n": "&#10;",
    "\r": "&#13;",
};

/** How an element is written, which its place in the tree decides. */
type PlaceType = {
    /** The depth of the element. The root is at 1. */
    depth: number;
    /** Spaces per level, or 0 inside content that must not get spaces. */
    indent: number;
    isPreserving: boolean;
};

/**
 * Writes an element and everything inside it as an XML 1.0 document that
 * `parseXml` reads back to the same tree.
 *
 * Text and attribute values are escaped, line breaks in attribute values
 * included, and an element with nothing inside is written as `<a/>`. Indented
 * lines are added only between elements and comments: an element that holds
 * text, or has `xml:space="preserve"`, is written as it is, with everything
 * inside it. Text nodes that sit next to each other read back as one, and
 * empty ones are not written.
 *
 * @throws {RangeError} When a name is not an XML name, when a text, value or
 * comment has a character XML 1.0 cannot hold, such as U+0000, when a
 * comment has `--` or a carriage return or ends with `-`, when an element is
 * more than 500 deep, or when `indent` is not a whole number from 0 to 16.
 *
 * @example
 * formatXml({
 *     element: {
 *         type: "element",
 *         name: "url",
 *         attributes: {},
 *         children: [{ type: "text", text: "https://a.com/?b=1&c=2" }],
 *     },
 *     declaration: false,
 * });
 * // "<url>https://a.com/?b=1&amp;c=2</url>"
 *
 * @see {@link parseXml}
 * @see {@link createXmlElement} Builds the tree from plain values.
 */
export function formatXml({
    element,
    indent = 2,
    declaration = true,
}: FormatXmlArgumentsType): string {
    if (!Number.isInteger(indent) || indent < 0 || indent > 16) {
        throw new RangeError(
            `formatXml: indent must be a whole number from 0 to 16, received ${String(indent)}`,
        );
    }

    const xml = writeElement(element, {
        depth: 1,
        indent,
        isPreserving: false,
    });
    if (!declaration) return xml;

    return `<?xml version="1.0" encoding="UTF-8"?>${indent === 0 ? "" : "\n"}${xml}`;
}

/** Writes one element with its attributes and content. */
function writeElement(
    { name, attributes, children }: XmlElementNodeType,
    { depth, indent, isPreserving }: PlaceType,
): string {
    if (depth > maximumDepth) {
        throw new RangeError(
            `formatXml: element must be at most ${String(maximumDepth)} elements deep, received a deeper one`,
        );
    }

    checkName(name, "element name");
    const start = `<${name}${writeAttributes(attributes)}`;
    const nodes = children.filter(
        (node) => node.type !== "text" || node.text !== "",
    );
    if (nodes.length === 0) return `${start}/>`;

    const preserves = isSpacePreserved(attributes, isPreserving);
    const hasMarkup = nodes.some((node) => node.type !== "text");
    const hasText = nodes.some((node) => node.type === "text");
    const isBlock = indent > 0 && !preserves && !hasText;
    const lineStart = isBlock ? `\n${" ".repeat(indent * depth)}` : "";
    const place = {
        depth: depth + 1,
        indent: isBlock ? indent : 0,
        isPreserving: preserves,
    };
    let content = "";
    for (const node of nodes) {
        content += lineStart + writeNode(node, place, hasMarkup);
    }

    const lineEnd = isBlock ? `\n${" ".repeat(indent * (depth - 1))}` : "";

    return `${start}>${content}${lineEnd}</${name}>`;
}

/** Throws unless the name is an XML name. */
function checkName(name: string, label: string): void {
    if (readXmlName(name, 0) === name) return;

    throw new RangeError(
        `formatXml: ${label} must be an XML name, received ${JSON.stringify(name)}`,
    );
}

/** Writes the attributes, each with a space before it. */
function writeAttributes(attributes: Readonly<Record<string, string>>): string {
    let output = "";
    for (const [name, value] of Object.entries(attributes)) {
        checkName(name, "attribute name");
        checkCharacters(value, "attribute value");
        const escaped = value.replaceAll(
            /[&<>"\t\n\r]/g,
            (character) => references[character]!,
        );
        output += ` ${name}="${escaped}"`;
    }

    return output;
}

/** Throws for a character that XML 1.0 cannot hold. */
function checkCharacters(text: string, label: string): void {
    const index = searchDisallowedXmlCharacter(text);
    if (index === -1) return;

    throw new RangeError(
        `formatXml: ${label} must be only characters XML 1.0 can hold, received ${describeCodeUnit(text, index)}`,
    );
}

/** Writes one child: an element, a text or a comment. */
function writeNode(
    node: XmlNodeType,
    place: PlaceType,
    hasMarkupSibling: boolean,
): string {
    if (node.type === "element") return writeElement(node, place);
    if (node.type === "comment") return writeComment(node.text);

    return writeText(node.text, hasMarkupSibling);
}

/** Writes a comment, which has no way to escape its text. */
function writeComment(text: string): string {
    checkCharacters(text, "comment");
    if (text.includes("--") || text.endsWith("-") || text.includes("\r")) {
        throw new RangeError(
            `formatXml: comment must be free of "--" and carriage returns and not end with "-", received ${JSON.stringify(text)}`,
        );
    }

    return `<!--${text}-->`;
}

/** Writes a text with the characters that mean something else escaped. */
function writeText(text: string, hasMarkupSibling: boolean): string {
    checkCharacters(text, "text");
    const escaped = text.replaceAll(
        /[&<>\r]/g,
        (character) => references[character]!,
    );
    // Written line breaks would be read as the layout of the file.
    if (hasMarkupSibling && !/[^ \t\n\r]/.test(text)) {
        return escaped.replaceAll("\n", "&#10;");
    }

    return escaped;
}
