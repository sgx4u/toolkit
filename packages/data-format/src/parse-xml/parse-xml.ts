import {
    normalizeXmlSource,
    readXmlDocument,
    XmlSyntaxError,
} from "../utils/read-xml.util.js";
import { searchDisallowedXmlCharacter } from "../utils/xml.util.js";
import type { XmlElementNodeType } from "./parse-xml.type.js";

/**
 * Reads a well-formed XML 1.0 document into a tree and returns its root
 * element, or `undefined` when the text is not well formed.
 *
 * Names keep their case and prefix, and every value stays text: `007` is not
 * turned into a number. `children` is always a list, in order. CDATA sections
 * and references become part of the text around them, comments inside the
 * root stay as nodes, and the XML declaration, processing instructions and
 * anything else outside the root are left out. A byte order mark is skipped
 * and line breaks become `\n`.
 *
 * In an element that holds elements or comments and no other text, spaces
 * that include a line break are the layout of the file and are left out.
 * They stay under `xml:space="preserve"`, and when written as a CDATA section
 * or a reference.
 *
 * A `<!DOCTYPE>` is skipped without being checked. Nothing it declares is
 * read, expanded or loaded: a reference to an entity it defines gives
 * `undefined`, and the attribute defaults it lists are not added.
 *
 * A wrong or missing end tag, a second root, a repeated attribute, an unknown
 * reference, a character XML cannot hold and an element more than 500 deep
 * all give `undefined`. Namespaces are not resolved. The text is already
 * decoded, so the encoding named in the declaration is not used.
 *
 * @example
 * parseXml('<price currency="INR">007</price>');
 * // { type: "element", name: "price", attributes: { currency: "INR" },
 * //   children: [{ type: "text", text: "007" }] }
 * @example
 * parseXml("<a><b></a></b>");
 * // undefined
 *
 * @see {@link findXmlElements}
 * @see {@link findXmlError} Says where and why a text is not read.
 * @see {@link formatXml}
 */
export function parseXml(text: string): XmlElementNodeType | undefined {
    const source = normalizeXmlSource(text);
    if (searchDisallowedXmlCharacter(source) !== -1) return undefined;

    try {
        return readXmlDocument(source);
    } catch (error) {
        if (error instanceof XmlSyntaxError) return undefined;
        throw error;
    }
}
