import type { RangeType } from "./range.util.js";

/**
 * One top-level block of a Markdown document. The blocks of a document are in
 * order and each one ends where the next starts, so a block holds the blank
 * lines after it.
 */
export type MarkdownBlockType = RangeType & {
    /**
     * `heading` is a `#` heading or a line underlined with `=` or `-`.
     * `fence` is a fenced code block. `table` is a table with a separator row.
     * `text` is anything else up to the next blank line: a paragraph, a list
     * or a quote.
     */
    kind: "heading" | "fence" | "table" | "text";
    /** The level of a heading, 1 to 6. */
    level?: number;
    /** The text of a heading, without its `#` marks or its underline. */
    title?: string;
    /**
     * Where the lines of a fence or the rows of a table start, after the
     * opening fence line or the separator row.
     */
    bodyStart?: number;
    /** Where those lines or rows end, before the closing fence line. */
    bodyEnd?: number;
    /** The marker that closes a fence, such as three backticks. */
    closing?: string;
};

type LineType = RangeType & {
    /** The line without its line break. */
    text: string;
};

/** A line of text that starts at the left margin: at most three spaces in. */
const marginPattern = /^ {0,3}\S/;
const fencePattern = /^ {0,3}(`{3,}|~{3,})/;
/** The `#` marks that open a heading, followed by a space, a tab or the end of the line. */
const headingPattern = /^ {0,3}(#{1,6})(?=[ \t]|$)/;
const underlinePattern = /^ {0,3}(=+|-+)[ \t]*$/;
/** One cell of a table's separator row, such as `---` or `:-:`. */
const separatorCellPattern = /^:?-+:?$/;

/**
 * Reads the top-level blocks of a Markdown document.
 *
 * Only blocks that start at the left margin are told apart: a fence or a
 * table inside a list item or a quote is part of that item's `text` block. A
 * fence without a closing line runs to the end of the document. Blank lines
 * before the first block belong to no block.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlockType[] {
    const lines = listLines(markdown);
    const blocks: MarkdownBlockType[] = [];
    let index = 0;

    while (index < lines.length) {
        const line = lines[index]!;
        const next = lines[index + 1];
        const fence = fencePattern.exec(line.text)?.[1];
        const heading = readHeading(line.text);
        let lastIndex = index;

        if (isBlank(line)) {
            index += 1;
            continue;
        } else if (fence !== undefined) {
            lastIndex = findFenceEnd(lines, index, fence);
            const closed =
                lastIndex > index && closesFence(lines[lastIndex]!, fence);
            blocks.push({
                kind: "fence",
                start: line.start,
                end: lines[lastIndex]!.end,
                bodyStart: line.end,
                bodyEnd: closed
                    ? lines[lastIndex]!.start
                    : lines[lastIndex]!.end,
                closing: fence,
            });
        } else if (heading !== undefined) {
            blocks.push({
                kind: "heading",
                start: line.start,
                end: line.end,
                ...heading,
            });
        } else if (next !== undefined && isTableStart(line, next)) {
            lastIndex = index + 1;
            while (isTableRow(lines[lastIndex + 1])) lastIndex += 1;
            blocks.push({
                kind: "table",
                start: line.start,
                end: lines[lastIndex]!.end,
                bodyStart: next.end,
                bodyEnd: lines[lastIndex]!.end,
            });
        } else if (
            next !== undefined &&
            marginPattern.test(line.text) &&
            underlinePattern.test(next.text)
        ) {
            lastIndex = index + 1;
            blocks.push({
                kind: "heading",
                start: line.start,
                end: next.end,
                level: next.text.trim().startsWith("=") ? 1 : 2,
                title: line.text.trim(),
            });
        } else {
            while (continuesText(lines, lastIndex + 1)) lastIndex += 1;
            blocks.push({
                kind: "text",
                start: line.start,
                end: lines[lastIndex]!.end,
            });
        }
        index = lastIndex + 1;
    }

    // A block holds the blank lines after it, so the blocks leave no gaps.
    for (const [blockIndex, block] of blocks.entries()) {
        block.end = blocks[blockIndex + 1]?.start ?? markdown.length;
    }

    return blocks;
}

/** Lists the lines of a text with their spans; each span holds the line break. */
function listLines(text: string): LineType[] {
    const lines: LineType[] = [];
    for (const match of text.matchAll(/([^\r\n]*)(\r?\n|$)/g)) {
        if (match[0] === "") continue;
        lines.push({
            text: match[1]!,
            start: match.index,
            end: match.index + match[0].length,
        });
    }

    return lines;
}

/** Reads a `#` heading line: its level and its title, or `undefined` when the line is no heading. */
function readHeading(
    text: string,
): Pick<MarkdownBlockType, "level" | "title"> | undefined {
    const opening = headingPattern.exec(text);
    if (opening === null) return undefined;

    return {
        level: opening[1]!.length,
        title: readHeadingTitle(text.slice(opening[0].length).trim()),
    };
}

/** Drops the closing `#` marks of a heading: a run at the end with a space or a tab before it. */
function readHeadingTitle(content: string): string {
    let end = content.length;
    while (end > 0 && content[end - 1] === "#") end -= 1;
    if (end === 0) return "";

    return content[end - 1] === " " || content[end - 1] === "\t"
        ? content.slice(0, end).trimEnd()
        : content;
}

/** Whether a line holds only whitespace. */
function isBlank(line: LineType): boolean {
    return line.text.trim() === "";
}

/** Finds the line that closes a fence, or the last line of the document when none does. */
function findFenceEnd(
    lines: readonly LineType[],
    openIndex: number,
    fence: string,
): number {
    for (let index = openIndex + 1; index < lines.length; index += 1) {
        if (closesFence(lines[index]!, fence)) return index;
    }

    return lines.length - 1;
}

/** Whether a line closes a fence: the same marker, at least as long, and nothing after it. */
function closesFence(line: LineType, fence: string): boolean {
    const marker = line.text.trim();

    return (
        marker.length >= fence.length &&
        marker === fence[0]!.repeat(marker.length) &&
        fencePattern.test(line.text)
    );
}

/** Whether two lines start a table: a row, then a separator row, both at the left margin. */
function isTableStart(line: LineType, next: LineType): boolean {
    return (
        isTableRow(line) && next.text.includes("|") && isSeparatorRow(next.text)
    );
}

/** Whether a line is the separator row of a table: cells of dashes between `|` marks, at the left margin. */
function isSeparatorRow(text: string): boolean {
    if (!marginPattern.test(text)) return false;

    let row = text.trim();
    if (row.startsWith("|")) row = row.slice(1);
    if (row.endsWith("|")) row = row.slice(0, -1);

    return row
        .split("|")
        .every((cell) => separatorCellPattern.test(cell.trim()));
}

/** Whether a line can be a row of a table: it starts at the left margin and holds a `|`. */
function isTableRow(line: LineType | undefined): boolean {
    return (
        line !== undefined &&
        marginPattern.test(line.text) &&
        line.text.includes("|")
    );
}

/** Whether a line belongs to the text block before it: it is not blank and starts no fence, `#` heading or table. */
function continuesText(lines: readonly LineType[], index: number): boolean {
    const line = lines[index];
    const next = lines[index + 1];

    return (
        line !== undefined &&
        !isBlank(line) &&
        !fencePattern.test(line.text) &&
        readHeading(line.text) === undefined &&
        !(next !== undefined && isTableStart(line, next))
    );
}
