import { escapeHtmlEntities } from "../escape-html-entities/escape-html-entities.js";
import type { HtmlEditType } from "../utils/html-edits.util.js";
import { xmlEntityNames } from "../utils/html-entities.util.js";
import { decodeReference } from "./feed-values.util.js";

/** Where a repair can be needed: what is left alone, `&` and a start tag. */
const markupPattern = /<!\[CDATA\[|<!--|<\?|<!DOCTYPE|&|<(?=[^\s<>!?/])/g;

/** A character reference, with its semicolon. */
const referencePattern =
    /&(?:#([0-9]+)|#[xX]([0-9a-fA-F]+)|([A-Za-z][A-Za-z0-9]*));/y;

/** A start tag whose attributes are all quoted. */
const startTagPattern =
    /<([^\s<>/"'=&]+)(?:\s+[^\s<>/"'=]+\s*=\s*(?:"[^<"]*"|'[^<']*'))*\s*\/?>/y;

/** What stands for a comment, instruction or DOCTYPE that is taken out. */
const emptyComment = "<!---->";

/**
 * Makes the common faults of feeds well formed: references XML does not know,
 * a bare `&`, and the things `parseXml` refuses or would join words in. The
 * text must already be free of characters XML cannot hold.
 */
export function repairXml(source: string): string {
    let output = "";
    let copied = 0;
    let isRootRead = false;
    markupPattern.lastIndex = 0;
    for (
        let match = markupPattern.exec(source);
        match !== null;
        match = markupPattern.exec(source)
    ) {
        const [mark] = match;
        const edit = readEdit(source, match.index, mark, !isRootRead);
        isRootRead ||= mark === "<";
        markupPattern.lastIndex = Math.max(edit.end, match.index + 1);
        output += source.slice(copied, edit.start) + edit.text;
        copied = edit.end;
    }

    return output + source.slice(copied);
}

/** What to write for the markup at `index`. */
function readEdit(
    source: string,
    index: number,
    mark: string,
    isFirstTag: boolean,
): HtmlEditType {
    if (mark === "&") return readReferenceEdit(source, index);
    if (mark === "<") {
        return isFirstTag ? readRootEdit(source, index) : keep(index + 1);
    }
    if (mark === "<![CDATA[") {
        return keep(findEnd(source, "]]>", index + 9));
    }

    const end =
        mark === "<!DOCTYPE"
            ? findDoctypeEnd(source, index)
            : findEnd(source, mark === "<?" ? "?>" : "-->", index + 2);

    return end === source.length
        ? keep(end)
        : { start: index, end, text: emptyComment };
}

/** Rewrites the reference at `index` as XML can read it. */
function readReferenceEdit(source: string, index: number): HtmlEditType {
    referencePattern.lastIndex = index;
    const match = referencePattern.exec(source);
    if (match === null) {
        return { start: index, end: index + 1, text: "&amp;" };
    }

    const [reference, decimal, hexadecimal, name] = match;
    const end = index + reference.length;
    if (name === undefined) {
        const code = Number(decimal ?? `0x${String(hexadecimal)}`);
        const text = isXmlCodePoint(code)
            ? reference.replace("&#X", "&#x")
            : "";
        return { start: index, end, text };
    }
    if (xmlEntityNames.has(name)) return keep(end);

    const decoded = decodeReference(reference);
    // The result is escaped again, so `&LT;` never becomes markup.
    const text =
        decoded === reference
            ? `&amp;${reference.slice(1)}`
            : escapeHtmlEntities({ text: decoded, level: "xml" });

    return { start: index, end, text };
}

/**
 * Keeps the line breaks of HTML written as elements, which `parseXml` would
 * otherwise drop between two inline elements. The root says it for the whole
 * document, and every text that is not HTML is trimmed when it is read.
 */
function readRootEdit(source: string, index: number): HtmlEditType {
    startTagPattern.lastIndex = index;
    const [tag, name] = startTagPattern.exec(source) ?? [];
    const after = index + 1;
    if (
        tag === undefined ||
        name === undefined ||
        /\sxml:space\s*=/.test(tag)
    ) {
        return keep(after);
    }

    const nameEnd = after + name.length;

    return { start: nameEnd, end: nameEnd, text: ' xml:space="preserve"' };
}

/** An edit that changes nothing and goes on at `end`. */
function keep(end: number): HtmlEditType {
    return { start: end, end, text: "" };
}

/** The index past the next `mark`, or the end of the text. */
function findEnd(source: string, mark: string, from: number): number {
    const found = source.indexOf(mark, from);

    return found === -1 ? source.length : found + mark.length;
}

/** The index past the DOCTYPE at `start`, with its quotes and its subset. */
function findDoctypeEnd(source: string, start: number): number {
    const pattern = /"[^"]*"|'[^']*'|<!--|[[\]>"']/g;
    pattern.lastIndex = start + 9;
    let isInSubset = false;
    for (
        let match = pattern.exec(source);
        match !== null;
        match = pattern.exec(source)
    ) {
        const [mark] = match;
        if (mark === '"' || mark === "'") break;
        if (mark === "<!--") {
            pattern.lastIndex = findEnd(source, "-->", pattern.lastIndex);
        } else if (mark === "[") isInSubset = true;
        else if (mark === "]") isInSubset = false;
        else if (mark === ">" && !isInSubset) return pattern.lastIndex;
    }

    return source.length;
}

/** Whether XML 1.0 can hold the character of the code point. */
function isXmlCodePoint(code: number): boolean {
    return (
        code === 0x9 ||
        code === 0xa ||
        code === 0xd ||
        (code >= 0x20 && code <= 0xd7ff) ||
        (code >= 0xe000 && code <= 0xfffd) ||
        (code >= 0x10000 && code <= 0x10ffff)
    );
}
