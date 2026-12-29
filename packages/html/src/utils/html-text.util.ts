import {
    blockElements,
    hiddenElements,
} from "../constants/html-elements.constant.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";

/**
 * What to add after the text of a link, or `""`. `hasText` tells whether the
 * link has any text of its own.
 */
type ReadLinkNoteType = (link: HtmlElementNodeType, hasText: boolean) => string;

/** The content of each outermost `pre`, and what links add to the text. */
type TextPartsType = {
    preformatted: string[];
    readLinkNote: ReadLinkNoteType | undefined;
};

/**
 * The readable text of a tree, as `stripHtml` returns it. The elements named
 * in `skipped` are left out with their content. `readLinkNote` is asked for
 * each `a`, and what it gives is written after the last text of the link.
 *
 * @example
 * readHtmlText(parseHtml("<p>a</p><p>b</p>")) // "a\nb"
 */
export function readHtmlText(
    nodes: readonly HtmlNodeType[],
    skipped: ReadonlySet<string> = hiddenElements,
    readLinkNote?: ReadLinkNoteType,
): string {
    const parts: TextPartsType = { preformatted: [], readLinkNote };
    const lines = readText(nodes, parts, skipped)
        .split("\n")
        .map((line) => line.replaceAll(/ {2,}/g, " ").trim())
        .filter((line) => line !== "");

    // A parsed text never holds `\0`, so it can mark where a `pre` goes.
    return lines
        .map((line) =>
            line.startsWith("\0")
                ? parts.preformatted[Number(line.slice(1))]!
                : line,
        )
        .join("\n");
}

/** The text of the nodes, with a line break around each block. */
function readText(
    nodes: readonly HtmlNodeType[],
    parts: TextPartsType,
    skipped: ReadonlySet<string>,
): string {
    let output = "";
    for (const node of nodes) {
        if (node.type === "text") {
            output += node.text
                .replaceAll("\u00a0", " ")
                .replaceAll(/[\t\n\f\r ]+/g, " ");
        } else if (node.type === "element" && !skipped.has(node.name)) {
            if (node.name === "pre") {
                output += markPreformatted(node.children, parts, skipped);
                continue;
            }

            let content = readText(node.children, parts, skipped);
            if (node.name === "a") content = addLinkNote(content, node, parts);
            if (blockElements.has(node.name)) output += `\n${content}\n`;
            else if (node.name === "td" || node.name === "th") {
                output += ` ${content} `;
            } else output += content;
        }
    }

    return output;
}

/** Keeps the text of a `pre` aside and returns the line that stands for it. */
function markPreformatted(
    nodes: readonly HtmlNodeType[],
    parts: TextPartsType,
    skipped: ReadonlySet<string>,
): string {
    // `\0` marks a block edge, which is one line break next to any other.
    const text = readPreformatted(nodes, parts, skipped)
        .replaceAll(/\n?\0+(?:\n\0+)*\n?/g, "\n")
        .replace(/^[ \t\n]*\n/, "")
        .trimEnd();
    if (text === "") return "\n";

    return `\n\0${parts.preformatted.push(text) - 1}\n`;
}

/** Adds the note of a link after its last text, also when that is a `pre`. */
function addLinkNote(
    content: string,
    link: HtmlElementNodeType,
    { preformatted, readLinkNote }: TextPartsType,
): string {
    if (readLinkNote === undefined) return content;
    const end = findTextEnd(content);
    const note = readLinkNote(link, end > 0);
    if (note === "") return content;

    let mark = end - 1;
    while (mark >= 0 && content[mark]! >= "0" && content[mark]! <= "9") {
        mark -= 1;
    }

    if (content[mark] === "\0") {
        preformatted[Number(content.slice(mark + 1, end))] += note;
        return content;
    }

    return content.slice(0, end) + note + content.slice(end);
}

/** Where the text ends, before trailing whitespace and block marks. */
function findTextEnd(text: string): number {
    // A loop, as a pattern anchored at the end backtracks on long whitespace.
    let end = text.length;
    while (end > 0 && /[\s\0]/.test(text[end - 1]!)) end -= 1;

    return end;
}

/** The text inside a `pre`, with its spaces and line breaks. */
function readPreformatted(
    nodes: readonly HtmlNodeType[],
    parts: TextPartsType,
    skipped: ReadonlySet<string>,
): string {
    let output = "";
    for (const node of nodes) {
        if (node.type === "text") {
            output += node.text.replaceAll("\u00a0", " ");
        } else if (node.type === "element" && !skipped.has(node.name)) {
            let content = readPreformatted(node.children, parts, skipped);
            if (node.name === "a" && parts.readLinkNote !== undefined) {
                const end = findTextEnd(content);
                const note = parts.readLinkNote(node, end > 0);
                content = content.slice(0, end) + note + content.slice(end);
            }
            if (node.name === "br") output += "\n";
            else if (blockElements.has(node.name)) {
                output += `\0${content}\0`;
            } else if (node.name === "td" || node.name === "th") {
                output += ` ${content} `;
            } else output += content;
        }
    }

    return output;
}
