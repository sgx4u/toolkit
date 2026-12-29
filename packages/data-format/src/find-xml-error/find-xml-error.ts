import {
    countXmlLines,
    normalizeXmlSource,
    readXmlDocument,
    XmlEntityError,
    XmlSyntaxError,
} from "../utils/read-xml.util.js";
import {
    describeCodeUnit,
    searchDisallowedXmlCharacter,
} from "../utils/xml.util.js";
import type { XmlErrorType } from "./find-xml-error.type.js";

/**
 * A comment, CDATA section or processing instruction, which declares nothing,
 * or an entity declaration with its quoted value, whose name is captured.
 */
const entityDeclarationPattern =
    /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<\?[\s\S]*?(?:\?>|$)|<!ENTITY[ \t\n]+([^ \t\n"']+)(?:[ \t\n]+(?:"[^"]*"|'[^']*'))?/g;

/**
 * Finds the first place where text is not XML that `parseXml` reads, and says
 * why.
 *
 * It returns `undefined` exactly when `parseXml` returns a tree, so it also
 * reports what `parseXml` refuses on purpose: an entity that a DOCTYPE
 * declares, and an element more than 500 deep.
 *
 * The place is where the reading stops: an element that is never closed is
 * reported at its start tag, a wrong end tag at that end tag, with the line of
 * the start tag in the message, and a text without a root element at its end,
 * where `offset` is its length.
 *
 * @example
 * findXmlError("<a>Tom & Jerry</a>");
 * // { message: "'&' starts no reference; write it as &amp;", offset: 7, line: 1, column: 8 }
 * findXmlError("<a>\n  <b></c>\n</a>");
 * // { message: "Expected </b> to close the <b> on line 2, found </c>", offset: 9, line: 2, column: 6 }
 * findXmlError("<a/>"); // undefined
 * @see {@link parseXml}
 */
export function findXmlError(text: string): XmlErrorType | undefined {
    const source = normalizeXmlSource(text);
    const disallowed = searchDisallowedXmlCharacter(source);
    let index = disallowed === -1 ? source.length : disallowed;
    let message =
        disallowed === -1
            ? undefined
            : `The character ${describeCodeUnit(source, disallowed)} is not allowed in XML`;

    try {
        readXmlDocument(source);
    } catch (error) {
        if (!(error instanceof XmlSyntaxError)) throw error;
        if (message === undefined || error.index < index) {
            index = error.index;
            message = describeError(source, error);
        }
    }

    if (message === undefined) return undefined;

    return {
        message,
        offset: findOffset(text, index),
        line: countXmlLines(source, index),
        column: index - source.slice(0, index).lastIndexOf("\n"),
    };
}

/** The message of an error, which says when a DOCTYPE declares the entity. */
function describeError(source: string, error: XmlSyntaxError): string {
    if (
        error instanceof XmlEntityError &&
        isDeclaredEntity(source.slice(0, error.index), error.entity)
    ) {
        return `The entity &${error.entity}; is declared in the DOCTYPE, which is not read`;
    }

    return error.message;
}

/** Whether a DOCTYPE in the text before the reference declares the entity. */
function isDeclaredEntity(before: string, entity: string): boolean {
    if (!before.includes("<!DOCTYPE")) return false;
    for (const [, name] of before.matchAll(entityDeclarationPattern)) {
        if (name === entity) return true;
    }

    return false;
}

/** The index in the text of an index in its normalized source. */
function findOffset(text: string, index: number): number {
    let offset = text.startsWith("\uFEFF") ? 1 : 0;
    for (let read = 0; read < index; read += 1) {
        offset += text.startsWith("\r\n", offset) ? 2 : 1;
    }

    return offset;
}
