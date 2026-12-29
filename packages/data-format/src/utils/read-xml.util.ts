import { maximumDepth } from "../constants/depth.constant.js";
import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";
import { setOwnKey } from "./record-keys.util.js";
import {
    isSpacePreserved,
    readXmlName,
    searchDisallowedXmlCharacter,
} from "./xml.util.js";

/** The XML declaration, which can only start a document. */
const declarationPattern =
    /<\?xml[ \t\n]+version[ \t\n]*=[ \t\n]*(?:"1\.[0-9]+"|'1\.[0-9]+')(?:[ \t\n]+encoding[ \t\n]*=[ \t\n]*(?:"[A-Za-z][\w.-]*"|'[A-Za-z][\w.-]*'))?(?:[ \t\n]+standalone[ \t\n]*=[ \t\n]*(?:"(?:yes|no)"|'(?:yes|no)'))?[ \t\n]*\?>/y;

/** A reference to one of the five named characters or to a code point. */
const referencePattern =
    /&(?:(lt|gt|amp|apos|quot)|#([0-9]+)|#x([0-9a-fA-F]+));/y;

const namedCharacters: Readonly<Record<string, string>> = {
    lt: "<",
    gt: ">",
    amp: "&",
    apos: "'",
    quot: '"',
};

/** An element whose end tag has not been read. */
type FrameType = {
    element: XmlElementNodeType;
    /** The index of its start tag. */
    start: number;
    isPreserving: boolean;
    /** Text read since the last child, not yet added. */
    text: string;
    /** Whether any of its text is more than the layout of the file. */
    hasContentText: boolean;
};

/** Something read from the source, and the index after it. */
type ReadType<Value> = { value: Value; end: number };

/** Why and where the source stops being XML. */
export class XmlSyntaxError extends Error {
    /** The index in the source that was read. */
    readonly index: number;

    constructor(message: string, index: number) {
        super(message);
        this.index = index;
    }
}

/** The source as XML reads it: no byte order mark, and `\n` line breaks. */
export function normalizeXmlSource(text: string): string {
    return text.replace(/^\uFEFF/, "").replaceAll(/\r\n?/g, "\n");
}

/** The line of an index, from 1. */
export function countXmlLines(source: string, index: number): number {
    let line = 1;
    for (
        let end = source.indexOf("\n");
        end !== -1 && end < index;
        end = source.indexOf("\n", end + 1)
    ) {
        line += 1;
    }

    return line;
}

/**
 * Reads a normalized source and returns its root element, or throws an
 * `XmlSyntaxError`. It does not look for characters XML cannot hold in the
 * source itself, which the caller does.
 */
export function readXmlDocument(source: string): XmlElementNodeType {
    const start = skipProlog(source);
    const root = readRoot(source, start);
    const end = skipMisc(source, root.end);
    if (end < source.length) failAfterRoot(source, end);

    return root.value;
}

/** The index of the root element, past the declaration and the DOCTYPE. */
function skipProlog(source: string): number {
    declarationPattern.lastIndex = 0;
    const declaration = declarationPattern.exec(source);
    let index = skipMisc(source, declaration?.[0].length ?? 0);
    if (source.startsWith("<!DOCTYPE", index)) {
        index = skipMisc(source, skipDoctype(source, index));
    }
    if (index === source.length) {
        fail("The text has no root element", index);
    }
    if (source[index] !== "<") {
        fail("Expected '<' to start the root element", index);
    }

    return index;
}

/**
 * Reads the element at `start` with everything inside it. It keeps its own
 * list of open elements, so nesting does not use the call stack.
 */
function readRoot(source: string, start: number): ReadType<XmlElementNodeType> {
    const open: FrameType[] = [];
    let index = start;
    for (;;) {
        const frame = open.at(-1);
        let end: number;
        if (frame !== undefined && source[index] !== "<") {
            end = readText(source, index, frame);
        } else if (frame !== undefined && source.startsWith("<!--", index)) {
            const comment = readComment(source, index);
            addComment(frame, comment.value);
            end = comment.end;
        } else if (
            frame !== undefined &&
            source.startsWith("<![CDATA[", index)
        ) {
            end = readCharacterData(source, index, frame);
        } else if (frame !== undefined && source.startsWith("<?", index)) {
            end = skipProcessingInstruction(source, index);
        } else if (frame !== undefined && source.startsWith("</", index)) {
            end = readEndTag(source, index, frame);
            closeElement(frame);
            open.pop();
            if (open.length === 0) return { value: frame.element, end };
        } else {
            const tag = readStartTag(source, index);
            if (open.length === maximumDepth) {
                fail(
                    `The element is more than ${String(maximumDepth)} elements deep`,
                    index,
                );
            }

            const { element, isEmpty } = tag.value;
            if (frame !== undefined) addElement(frame, element);
            if (!isEmpty) {
                open.push({
                    element,
                    start: index,
                    isPreserving: isSpacePreserved(
                        element.attributes,
                        frame?.isPreserving ?? false,
                    ),
                    text: "",
                    hasContentText: false,
                });
            } else if (frame === undefined) {
                return { value: element, end: tag.end };
            }

            end = tag.end;
        }

        index = end;
    }
}

/** The index past the spaces, comments and processing instructions. */
function skipMisc(source: string, start: number): number {
    let index = start;
    for (;;) {
        index = skipSpaces(source, index);
        if (source.startsWith("<!--", index)) {
            index = readComment(source, index).end;
        } else if (source.startsWith("<?", index)) {
            index = skipProcessingInstruction(source, index);
        } else {
            return index;
        }
    }
}

/** Throws the error for what cannot follow the root element. */
function failAfterRoot(source: string, index: number): never {
    if (source.startsWith("<!DOCTYPE", index)) {
        fail("A DOCTYPE is allowed only before the root element", index);
    }
    if (source[index] === "<") {
        if (readXmlName(source, index + 1) !== undefined) {
            fail("Only one root element is allowed", index);
        }

        const name = source.startsWith("</", index)
            ? readXmlName(source, index + 2)
            : undefined;
        if (name !== undefined) fail(`Unexpected end tag </${name}>`, index);
    }

    fail("Unexpected text after the root element", index);
}

/**
 * The index past the DOCTYPE at `start`. Only its end is looked for, past
 * quoted values, comments, processing instructions and one `[…]` subset.
 */
function skipDoctype(source: string, start: number): number {
    const nameStart = skipSpaces(source, start + 9);
    if (
        nameStart === start + 9 ||
        readXmlName(source, nameStart) === undefined
    ) {
        fail("Expected a space and a name after <!DOCTYPE", start + 9);
    }

    let isInSubset = false;
    let index = nameStart;
    while (index < source.length) {
        const character = source.charAt(index);
        let end = index + 1;
        if (character === '"' || character === "'") {
            end = source.indexOf(character, index + 1) + 1;
            if (end === 0) break;
        } else if (isInSubset && source.startsWith("<!--", index)) {
            end = readComment(source, index).end;
        } else if (isInSubset && source.startsWith("<?", index)) {
            end = skipProcessingInstruction(source, index);
        } else if (character === "[") {
            if (isInSubset) fail("Unexpected '[' in the DOCTYPE", index);
            isInSubset = true;
        } else if (character === "]") {
            end = skipSpaces(source, index + 1);
            if (!isInSubset) fail("Unexpected ']' in the DOCTYPE", index);
            if (source[end] !== ">") fail("Expected '>' after ']'", end);
            return end + 1;
        } else if (!isInSubset && character === ">") {
            return end;
        } else if (!isInSubset && character === "<") {
            fail("Unexpected '<' in the DOCTYPE", index);
        }

        index = end;
    }

    fail("The DOCTYPE is not closed", start);
}

/** Throws the error of this reader. */
function fail(message: string, index: number): never {
    throw new XmlSyntaxError(message, index);
}

/** Reads the text up to the next tag into the frame. */
function readText(source: string, start: number, frame: FrameType): number {
    const end = source.indexOf("<", start);
    if (end === -1) failUnclosed(frame);

    const raw = source.slice(start, end);
    const sectionEnd = raw.indexOf("]]>");
    if (sectionEnd !== -1) {
        // A bad reference before it is the earlier error.
        decodeReferences(raw.slice(0, sectionEnd), start);
        fail("']]>' is not allowed in text", start + sectionEnd);
    }

    frame.text += decodeReferences(raw, start);
    if (/[^ \t\n]/.test(raw)) frame.hasContentText = true;

    return end;
}

/** Reads the comment at `start`, which cannot hold `--`. */
function readComment(source: string, start: number): ReadType<string> {
    const end = source.indexOf("--", start + 4);
    if (end === -1) fail("The comment is not closed", start);
    if (source[end + 2] !== ">") fail("'--' is not allowed in a comment", end);

    return { value: source.slice(start + 4, end), end: end + 3 };
}

/** Adds a comment after the text before it. */
function addComment(frame: FrameType, text: string): void {
    addText(frame);
    frame.element.children.push({ type: "comment", text });
}

/** Reads the CDATA section at `start` into the frame. */
function readCharacterData(
    source: string,
    start: number,
    frame: FrameType,
): number {
    const end = source.indexOf("]]>", start + 9);
    if (end === -1) fail("The CDATA section is not closed", start);

    const text = source.slice(start + 9, end);
    frame.text += text;
    if (text !== "") frame.hasContentText = true;

    return end + 3;
}

/** The index past the processing instruction at `start`. */
function skipProcessingInstruction(source: string, start: number): number {
    const target = readXmlName(source, start + 2);
    if (target === undefined) fail("Expected a name after '<?'", start + 2);
    if (target.toLowerCase() === "xml") {
        fail(
            start === 0
                ? "The XML declaration is not valid"
                : "An XML declaration is allowed only at the very start",
            start,
        );
    }

    const afterTarget = start + 2 + target.length;
    if (source.startsWith("?>", afterTarget)) return afterTarget + 2;
    if (skipSpaces(source, afterTarget) === afterTarget) {
        fail(`Expected a space or '?>' after <?${target}`, afterTarget);
    }

    const end = source.indexOf("?>", afterTarget);
    if (end === -1) fail("The processing instruction is not closed", start);

    return end + 2;
}

/** The index past the end tag at `start`, which must close the frame. */
function readEndTag(source: string, start: number, frame: FrameType): number {
    const { name } = frame.element;
    const found = readXmlName(source, start + 2);
    if (found === undefined) fail("Expected a name after '</'", start + 2);
    if (found !== name) {
        const line = String(countXmlLines(source, frame.start));
        fail(
            `Expected </${name}> to close the <${name}> on line ${line}, found </${found}>`,
            start,
        );
    }

    const end = skipSpaces(source, start + 2 + name.length);
    if (source[end] !== ">") fail(`Expected '>' to end </${name}`, end);

    return end + 1;
}

/** Adds the last text and drops the text that is only layout. */
function closeElement(frame: FrameType): void {
    addText(frame);
    const { children } = frame.element;
    if (frame.hasContentText || frame.isPreserving) return;
    if (children.every((child) => child.type === "text")) return;

    frame.element.children = children.filter(
        (child) => child.type !== "text" || !child.text.includes("\n"),
    );
}

/** Reads the start tag or empty element tag at `start`, which is a `<`. */
function readStartTag(
    source: string,
    start: number,
): ReadType<{ element: XmlElementNodeType; isEmpty: boolean }> {
    const name = readXmlName(source, start + 1);
    if (name === undefined) failMarkup(source, start);

    const attributes: Record<string, string> = {};
    let index = start + 1 + name.length;
    for (;;) {
        const next = skipSpaces(source, index);
        const isEmpty = source.startsWith("/>", next);
        if (isEmpty || source[next] === ">") {
            return {
                value: {
                    element: {
                        type: "element",
                        name,
                        attributes,
                        children: [],
                    },
                    isEmpty,
                },
                end: next + (isEmpty ? 2 : 1),
            };
        }
        if (next === source.length) {
            fail(`The start tag <${name}> is not closed`, start);
        }
        if (next === index) fail("Expected a space, '>' or '/>'", next);

        const attribute = readAttribute(source, next);
        const [attributeName, value] = attribute.value;
        if (Object.hasOwn(attributes, attributeName)) {
            fail(`The attribute ${attributeName} is repeated`, next);
        }

        setOwnKey(attributes, attributeName, value);
        index = attribute.end;
    }
}

/** Adds a child element after the text before it. */
function addElement(frame: FrameType, element: XmlElementNodeType): void {
    addText(frame);
    frame.element.children.push(element);
}

/** The index past the spaces, tabs and line breaks at `index`. */
function skipSpaces(source: string, index: number): number {
    let end = index;
    while (
        source[end] === " " ||
        source[end] === "\n" ||
        source[end] === "\t"
    ) {
        end += 1;
    }

    return end;
}

/** Throws the error for an element whose end tag never comes. */
function failUnclosed({ element, start }: FrameType): never {
    fail(`The element <${element.name}> is never closed`, start);
}

/** The text, which starts at `start`, with its references replaced. */
function decodeReferences(text: string, start: number): string {
    let output = "";
    let copied = 0;
    for (
        let index = text.indexOf("&");
        index !== -1;
        index = text.indexOf("&", copied)
    ) {
        referencePattern.lastIndex = index;
        const match = referencePattern.exec(text);
        if (match === null) failReference(text, index, start + index);

        const [reference, name, decimal, hexadecimal] = match;
        const character =
            name === undefined
                ? decodeCodePoint(Number(decimal ?? `0x${String(hexadecimal)}`))
                : namedCharacters[name];
        if (character === undefined) {
            fail(`${reference} is not a character XML can hold`, start + index);
        }

        output += text.slice(copied, index) + character;
        copied = index + reference.length;
    }

    return output + text.slice(copied);
}

/** Adds the text read since the last child as one node. */
function addText(frame: FrameType): void {
    if (frame.text === "") return;
    frame.element.children.push({ type: "text", text: frame.text });
    frame.text = "";
}

/** Throws the error for a `<` that no name follows. */
function failMarkup(source: string, start: number): never {
    if (source.startsWith("<!DOCTYPE", start)) {
        fail("A DOCTYPE is allowed only once, before the root element", start);
    }
    if (source.startsWith("<![CDATA[", start)) {
        fail("A CDATA section is allowed only inside the root element", start);
    }
    if (source.startsWith("</", start)) {
        fail("Expected the root element, found an end tag", start);
    }

    fail("Expected a name after '<'; write '<' in text as &lt;", start);
}

/** Reads one `name="value"` at `start`. */
function readAttribute(
    source: string,
    start: number,
): ReadType<[string, string]> {
    const name = readXmlName(source, start);
    if (name === undefined) fail("Expected an attribute name", start);
    const equals = skipSpaces(source, start + name.length);
    if (source[equals] !== "=") {
        fail(`Expected '=' after the attribute ${name}`, equals);
    }

    const open = skipSpaces(source, equals + 1);
    const quote = source[open];
    if (quote !== '"' && quote !== "'") {
        fail(`The value of the attribute ${name} must be in quotes`, open);
    }

    const close = source.indexOf(quote, open + 1);
    if (close === -1) {
        fail(`The value of the attribute ${name} is not closed`, open);
    }

    // Written spaces become plain spaces; referenced ones are kept.
    const raw = source.slice(open + 1, close).replaceAll(/[\t\n]/g, " ");
    const markup = raw.indexOf("<");
    if (markup !== -1) {
        // A bad reference before it is the earlier error.
        decodeReferences(raw.slice(0, markup), open + 1);
        fail("'<' is not allowed in an attribute value", open + 1 + markup);
    }

    return {
        value: [name, decodeReferences(raw, open + 1)],
        end: close + 1,
    };
}

/** Throws the error for the `&` at `index` that starts no known reference. */
function failReference(text: string, index: number, at: number): never {
    if (text[index + 1] === "#") fail("Bad character reference", at);

    const name = readXmlName(text, index + 1);
    if (name === undefined || text[index + 1 + name.length] !== ";") {
        fail("'&' starts no reference; write it as &amp;", at);
    }

    throw new XmlEntityError(name, at);
}

/** The character of a code point, if XML 1.0 can hold it. */
function decodeCodePoint(codePoint: number): string | undefined {
    if (codePoint > 0x10_ff_ff) return undefined;
    const character = String.fromCodePoint(codePoint);

    return searchDisallowedXmlCharacter(character) === -1
        ? character
        : undefined;
}

/** A named reference that XML does not have. */
export class XmlEntityError extends XmlSyntaxError {
    /** The name between `&` and `;`. */
    readonly entity: string;

    constructor(entity: string, index: number) {
        super(
            `Unknown entity &${entity};; XML has only &lt; &gt; &amp; &apos; and &quot;`,
            index,
        );
        this.entity = entity;
    }
}
