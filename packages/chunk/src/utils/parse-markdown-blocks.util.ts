/** One physical line, including its line break in `end` when it has one. */
export type MarkdownLineType = {
    start: number;
    end: number;
    text: string;
};

type MarkdownBlockBaseType = {
    start: number;
    end: number;
    lineSpans: readonly MarkdownLineType[];
    /** Heading titles in force after this block, outermost first. */
    headingPath: readonly string[];
};

/** What a fenced code block needs to be closed and reopened. */
type FenceFieldsType = {
    fenceMarker: string;
    fenceRemainder: string;
    hasClosingFence: boolean;
    /**
     * Text before the marker on the opening line: the fence's own indent,
     * after any `> ` or list indent of the block that contains it. A
     * reopened or closed fence repeats it so the code stays in place.
     */
    linePrefix: string;
};

/**
 * A fenced code block with source offsets, at the top level or inside a
 * list item or blockquote. `end` includes the closing line when there is one.
 */
export type MarkdownFenceType = FenceFieldsType & {
    start: number;
    end: number;
    lineSpans: readonly MarkdownLineType[];
};

/**
 * A Markdown block with source offsets.
 *
 * The blocks partition the string. `start` of the first block is 0 and `end`
 * of the last is the string length, including blank lines that sit between
 * blocks.
 */
export type MarkdownBlockType = MarkdownBlockBaseType &
    (
        | {
              kind: "heading";
              headingLevel: number;
              headingText: string;
          }
        | { kind: "paragraph" }
        | {
              kind: "list-item";
              /** Fences inside the item, in order. */
              fences: readonly MarkdownFenceType[];
          }
        | {
              kind: "blockquote";
              /** Fences inside the quote, in order. */
              fences: readonly MarkdownFenceType[];
          }
        | { kind: "thematic-break" }
        | { kind: "table" }
        | ({ kind: "code-fence" } & FenceFieldsType)
    );

type RawMarkdownBlockType = FenceFieldsType & {
    kind: MarkdownBlockType["kind"];
    lineSpans: readonly MarkdownLineType[];
    headingLevel: number;
    headingText: string;
};

/**
 * Parses `markdown` into blocks in document order.
 *
 * The parser recognizes ATX and setext headings, fenced code, GFM tables,
 * list items, blockquotes, thematic breaks, and paragraphs. It is not a full
 * CommonMark parser. Indented code blocks and raw HTML are paragraphs.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlockType[] {
    const lines = splitPhysicalLines(markdown);
    const rawBlocks: RawMarkdownBlockType[] = [];
    let index = 0;

    while (index < lines.length) {
        const line = lines[index] as MarkdownLineType;
        if (isBlankLine(line.text)) {
            index += 1;
            continue;
        }

        const fence = readFence(lines, index);
        if (fence !== undefined) {
            rawBlocks.push(fence.block);
            index = fence.nextIndex;
            continue;
        }

        const atxHeading = readAtxHeading(line);
        if (atxHeading !== undefined) {
            rawBlocks.push(atxHeading);
            index += 1;
            continue;
        }

        const table = readTable(lines, index);
        if (table !== undefined) {
            rawBlocks.push(table.block);
            index = table.nextIndex;
            continue;
        }

        const listItem = readListItem(lines, index);
        if (listItem !== undefined) {
            rawBlocks.push(listItem.block);
            index = listItem.nextIndex;
            continue;
        }

        const blockquote = readBlockquote(lines, index);
        if (blockquote !== undefined) {
            rawBlocks.push(blockquote.block);
            index = blockquote.nextIndex;
            continue;
        }

        if (isThematicBreak(line.text)) {
            rawBlocks.push(rawBlock("thematic-break", [line]));
            index += 1;
            continue;
        }

        const paragraph = readParagraph(lines, index);
        rawBlocks.push(paragraph.block);
        index = paragraph.nextIndex;
    }

    return placeBlocks(markdown, rawBlocks);
}

/** True when `block` must not be cut except when that block alone is too big. */
export function isProtectedMarkdownBlock(
    block: Pick<MarkdownBlockType, "kind">,
): boolean {
    return (
        block.kind === "code-fence" ||
        block.kind === "table" ||
        block.kind === "list-item"
    );
}

/** The opening fence line to put at the start of a later part of `fence`. */
export function fenceOpening(
    markdown: string,
    fence: MarkdownFenceType,
): string {
    return `${fence.linePrefix}${fence.fenceMarker}${fence.fenceRemainder}${fenceLineBreak(markdown, fence)}`;
}

/** `text` followed by the closing fence line, on a line of its own. */
export function closeFence(
    markdown: string,
    fence: MarkdownFenceType,
    text: string,
): string {
    const lineBreak = fenceLineBreak(markdown, fence);
    const separator = /[\r\n]$/.test(text) ? "" : lineBreak;
    return `${text}${separator}${fence.linePrefix}${fence.fenceMarker}${lineBreak}`;
}

function splitPhysicalLines(markdown: string): MarkdownLineType[] {
    const lines: MarkdownLineType[] = [];
    let start = 0;
    for (const match of markdown.matchAll(/\r\n|\n|\r/g)) {
        const matchIndex = match.index as number;
        const end = matchIndex + match[0].length;
        lines.push({
            start,
            end,
            text: markdown.slice(start, matchIndex),
        });
        start = end;
    }
    if (start < markdown.length || lines.length === 0) {
        lines.push({
            start,
            end: markdown.length,
            text: markdown.slice(start),
        });
    }
    return lines;
}

function readFence(
    lines: readonly MarkdownLineType[],
    index: number,
): { block: RawMarkdownBlockType; nextIndex: number } | undefined {
    const openingLine = lines[index] as MarkdownLineType;
    const opening = readFenceOpening(openingLine.text);
    if (opening === undefined) return undefined;

    let nextIndex = index + 1;
    let hasClosingFence = false;
    while (nextIndex < lines.length) {
        const current = lines[nextIndex];
        if (
            current !== undefined &&
            isFenceClosingLine(current.text, opening.marker)
        ) {
            hasClosingFence = true;
            nextIndex += 1;
            break;
        }
        nextIndex += 1;
    }

    return {
        block: {
            ...rawBlock("code-fence", lines.slice(index, nextIndex)),
            fenceMarker: opening.marker,
            fenceRemainder: opening.remainder,
            hasClosingFence,
            linePrefix: opening.indent,
        },
        nextIndex,
    };
}

/** True when `text` closes an opening fence of `marker`. */
export function isFenceClosingLine(text: string, marker: string): boolean {
    const match = /^( {0,3})([`~]+)[ \t]*$/.exec(text);
    if (match === null) return false;
    const closing = match[2] as string;
    const character = marker[0];
    if (character === undefined) return false;
    if (closing.length < marker.length) return false;
    for (const symbol of closing) {
        if (symbol !== character) return false;
    }
    return true;
}

function readTable(
    lines: readonly MarkdownLineType[],
    index: number,
): { block: RawMarkdownBlockType; nextIndex: number } | undefined {
    if (!isTableStart(lines, index)) return undefined;
    let nextIndex = index + 2;
    while (nextIndex < lines.length) {
        const current = lines[nextIndex] as MarkdownLineType;
        if (isBlankLine(current.text)) break;
        if (!current.text.includes("|")) break;
        if (readFenceOpening(current.text) !== undefined) break;
        if (readAtxHeading(current) !== undefined) break;
        nextIndex += 1;
    }
    return {
        block: rawBlock("table", lines.slice(index, nextIndex)),
        nextIndex,
    };
}

function readListItem(
    lines: readonly MarkdownLineType[],
    index: number,
): { block: RawMarkdownBlockType; nextIndex: number } | undefined {
    const first = lines[index] as MarkdownLineType;
    const marker = readListMarker(first.text);
    if (marker === undefined) return undefined;

    let nextIndex = index + 1;
    while (nextIndex < lines.length) {
        const current = lines[nextIndex] as MarkdownLineType;
        if (isBlankLine(current.text)) {
            const lookAhead = nextContentLine(lines, nextIndex + 1);
            if (lookAhead === undefined) {
                nextIndex = lines.length;
                break;
            }
            // After a blank line only text indented to the item's content
            // stays in it, as in CommonMark. Anything less starts a new block.
            const lookAheadLine = lines[lookAhead] as MarkdownLineType;
            if (
                skipIndent(lookAheadLine.text, 0, 0).column <
                marker.contentIndent
            ) {
                break;
            }
            nextIndex = lookAhead;
            continue;
        }
        if (endsListItem(current, marker.indent)) break;
        nextIndex += 1;
    }

    return {
        block: rawBlock("list-item", lines.slice(index, nextIndex)),
        nextIndex,
    };
}

function readBlockquote(
    lines: readonly MarkdownLineType[],
    index: number,
): { block: RawMarkdownBlockType; nextIndex: number } | undefined {
    const first = lines[index] as MarkdownLineType;
    if (!isBlockquoteLine(first.text)) return undefined;

    let nextIndex = index + 1;
    while (nextIndex < lines.length) {
        const current = lines[nextIndex] as MarkdownLineType;
        if (isBlankLine(current.text)) {
            const lookAhead = nextContentLine(lines, nextIndex + 1);
            const looked =
                lookAhead === undefined ? undefined : lines[lookAhead];
            if (looked !== undefined && isBlockquoteLine(looked.text)) {
                nextIndex += 1;
                continue;
            }
            break;
        }
        if (!isBlockquoteLine(current.text)) break;
        nextIndex += 1;
    }

    return {
        block: rawBlock("blockquote", lines.slice(index, nextIndex)),
        nextIndex,
    };
}

/**
 * Reads a paragraph, or a setext heading when a setext underline ends it.
 *
 * As in CommonMark, every line of the paragraph becomes the heading text, and
 * the underline is checked before `startsNewBlock` so `---` under text is a
 * heading rather than a thematic break.
 */
function readParagraph(
    lines: readonly MarkdownLineType[],
    index: number,
): { block: RawMarkdownBlockType; nextIndex: number } {
    let nextIndex = index + 1;
    while (nextIndex < lines.length) {
        const current = lines[nextIndex] as MarkdownLineType;
        const headingLevel = setextUnderlineLevel(current.text);
        if (headingLevel !== undefined) {
            const textLines = lines.slice(index, nextIndex);
            return {
                block: {
                    ...rawBlock("heading", [...textLines, current]),
                    headingLevel,
                    headingText: textLines
                        .map((line) => line.text.trim())
                        .join(" "),
                },
                nextIndex: nextIndex + 1,
            };
        }
        if (startsNewBlock(lines, nextIndex)) break;
        nextIndex += 1;
    }
    return {
        block: rawBlock("paragraph", lines.slice(index, nextIndex)),
        nextIndex,
    };
}

function placeBlocks(
    markdown: string,
    rawBlocks: readonly RawMarkdownBlockType[],
): MarkdownBlockType[] {
    const placed: MarkdownBlockType[] = [];
    const headingStack: { level: number; text: string }[] = [];

    for (let index = 0; index < rawBlocks.length; index++) {
        const raw = rawBlocks[index] as RawMarkdownBlockType;
        const previous = placed[placed.length - 1];
        const start = previous === undefined ? 0 : previous.end;
        const next = rawBlocks[index + 1];
        const nextLine = next?.lineSpans[0];
        const end = nextLine === undefined ? markdown.length : nextLine.start;

        if (raw.kind === "heading") {
            while (headingStack.length > 0) {
                const top = headingStack[headingStack.length - 1];
                if (top === undefined || top.level < raw.headingLevel) break;
                headingStack.pop();
            }
            headingStack.push({
                level: raw.headingLevel,
                text: raw.headingText,
            });
        }

        const headingPath = headingStack.map((entry) => entry.text);
        placed.push(toPublicBlock(raw, start, end, headingPath));
    }

    return placed;
}

/**
 * The line break the fence's opening line ends with, so fence lines built
 * for a split use the document's own style. A fence is only split when
 * more lines follow the opening line, so that line always has a break.
 */
function fenceLineBreak(markdown: string, fence: MarkdownFenceType): string {
    const opening = fence.lineSpans[0] as MarkdownLineType;
    return markdown.slice(opening.start + opening.text.length, opening.end);
}

function nextContentLine(
    lines: readonly MarkdownLineType[],
    index: number,
): number | undefined {
    for (let cursor = index; cursor < lines.length; cursor++) {
        const line = lines[cursor];
        if (line !== undefined && !isBlankLine(line.text)) return cursor;
    }
    return undefined;
}

function endsListItem(line: MarkdownLineType, markerIndent: number): boolean {
    const marker = readListMarker(line.text);
    if (marker !== undefined && marker.indent <= markerIndent) return true;
    if (skipIndent(line.text, 0, 0).column > markerIndent) return false;
    if (readFenceOpening(line.text) !== undefined) return true;
    if (readAtxHeading(line) !== undefined) return true;
    if (isThematicBreak(line.text)) return true;
    if (isBlockquoteLine(line.text)) return true;
    return false;
}

/** Heading level a setext underline gives, or `undefined` for another line. */
function setextUnderlineLevel(text: string): number | undefined {
    const match = /^ {0,3}(=+|-+)[ \t]*$/.exec(text);
    if (match === null) return undefined;
    return match[1]?.startsWith("=") === true ? 1 : 2;
}

function startsNewBlock(
    lines: readonly MarkdownLineType[],
    index: number,
): boolean {
    const line = lines[index] as MarkdownLineType;
    if (isBlankLine(line.text)) return true;
    if (readFenceOpening(line.text) !== undefined) return true;
    if (readAtxHeading(line) !== undefined) return true;
    if (isThematicBreak(line.text)) return true;
    if (isBlockquoteLine(line.text)) return true;
    if (readListMarker(line.text) !== undefined) return true;
    if (isTableStart(lines, index)) return true;
    return false;
}

function isBlockquoteLine(text: string): boolean {
    return /^ {0,3}>/.test(text);
}

function isTableStart(
    lines: readonly MarkdownLineType[],
    index: number,
): boolean {
    const header = lines[index];
    const separator = lines[index + 1];
    if (header === undefined || separator === undefined) return false;
    if (!header.text.includes("|")) return false;
    // Tables are read before lists, so a bullet that looks like a header
    // would otherwise be parsed as a table and repeated on a later chunk.
    if (readListMarker(header.text) !== undefined) return false;
    const separatorCells = tableSeparatorCellCount(separator.text);
    return (
        separatorCells !== undefined &&
        separatorCells === tableCells(header.text).length
    );
}

type ListMarkerType = {
    /** Spaces before the marker. */
    indent: number;
    /** Column where the item's content starts, with tabs at stops of 4. */
    contentIndent: number;
    /** Index in the line's text where the item's content starts. */
    contentStart: number;
};

/** The list marker on `text`, or `undefined` when the line has none. */
function readListMarker(text: string): ListMarkerType | undefined {
    const match = /^( {0,3})([-*+]|\d{1,9}[.)])[ \t]/.exec(text);
    if (match === null) return undefined;
    const indent = (match[1] as string).length;
    const markerEnd = match[0].length - 1;
    const content = skipIndent(text, markerEnd, markerEnd);
    // Five or more columns after the marker start indented code, so the
    // content starts one column after the marker, as in CommonMark.
    if (content.column - markerEnd > 4) {
        return {
            indent,
            contentIndent: markerEnd + 1,
            contentStart: markerEnd + 1,
        };
    }
    return {
        indent,
        contentIndent: content.column,
        contentStart: content.index,
    };
}

/** Cell count of a GFM delimiter row, or `undefined` when `text` is not one. */
function tableSeparatorCellCount(text: string): number | undefined {
    if (!text.includes("|")) return undefined;
    const cells = tableCells(text);
    return cells.every((cell) => /^:?-+:?$/.test(cell))
        ? cells.length
        : undefined;
}

/**
 * Trimmed cells of a table row. A pipe after an odd number of backslashes
 * is escaped and does not split a cell; `\\|` is a backslash, then a split.
 */
function tableCells(text: string): string[] {
    const trimmed = text.trim();
    const row = trimmed.startsWith("|") ? trimmed.slice(1) : trimmed;
    const cells: string[] = [];
    let cellStart = 0;
    let backslashes = 0;
    for (let index = 0; index < row.length; index++) {
        const character = row[index];
        if (character === "|" && backslashes % 2 === 0) {
            cells.push(row.slice(cellStart, index).trim());
            cellStart = index + 1;
        }
        backslashes = character === "\\" ? backslashes + 1 : 0;
    }
    // A pipe that ends the row closes the last cell instead of opening one.
    if (cellStart < row.length || cells.length === 0) {
        cells.push(row.slice(cellStart).trim());
    }
    return cells;
}

function isThematicBreak(text: string): boolean {
    return /^( {0,3})([-*_])(?:[ \t]*\2){2,}[ \t]*$/.test(text);
}

/**
 * Reads an ATX heading with a linear scan.
 *
 * Regexes for the optional closing `#` run backtrack quadratically on long
 * runs of spaces or tabs, and this text is untrusted.
 */
function readAtxHeading(
    line: MarkdownLineType,
): RawMarkdownBlockType | undefined {
    const text = line.text;
    let cursor = 0;
    while (cursor < 3 && text[cursor] === " ") cursor += 1;

    const marksStart = cursor;
    while (text[cursor] === "#") cursor += 1;
    const headingLevel = cursor - marksStart;
    if (headingLevel < 1 || headingLevel > 6) return undefined;
    if (cursor < text.length && !isSpaceOrTab(text[cursor])) return undefined;

    return {
        ...rawBlock("heading", [line]),
        headingLevel,
        headingText: stripClosingSequence(text.slice(cursor)),
    };
}

/** Removes trailing whitespace and a closing `#` run that follows a space. */
function stripClosingSequence(content: string): string {
    let end = content.length;
    while (end > 0 && isSpaceOrTab(content[end - 1])) end -= 1;

    let hashStart = end;
    while (hashStart > 0 && content[hashStart - 1] === "#") hashStart -= 1;
    const closesHeading =
        hashStart < end &&
        (hashStart === 0 || isSpaceOrTab(content[hashStart - 1]));

    return content.slice(0, closesHeading ? hashStart : end).trim();
}

function isSpaceOrTab(character: string | undefined): boolean {
    return character === " " || character === "\t";
}

function rawBlock(
    kind: MarkdownBlockType["kind"],
    lineSpans: readonly MarkdownLineType[],
): RawMarkdownBlockType {
    return {
        kind,
        lineSpans,
        headingLevel: 0,
        headingText: "",
        fenceMarker: "",
        fenceRemainder: "",
        hasClosingFence: false,
        linePrefix: "",
    };
}

function isBlankLine(text: string): boolean {
    return /^[ \t]*$/.test(text);
}

/**
 * Opening fence on `text`, or `undefined` when the line is not one.
 *
 * A backtick fence whose info string contains a backtick is not an opening.
 */
function readFenceOpening(
    text: string,
): { indent: string; marker: string; remainder: string } | undefined {
    const match = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(text);
    if (match === null) return undefined;
    const marker = match[2] as string;
    const remainder = match[3] as string;
    if (marker.startsWith("`") && remainder.includes("`")) return undefined;
    return { indent: match[1] as string, marker, remainder };
}

function toPublicBlock(
    raw: RawMarkdownBlockType,
    start: number,
    end: number,
    headingPath: readonly string[],
): MarkdownBlockType {
    const base = { start, end, lineSpans: raw.lineSpans, headingPath };
    if (raw.kind === "heading") {
        return {
            ...base,
            kind: "heading",
            headingLevel: raw.headingLevel,
            headingText: raw.headingText,
        };
    }
    if (raw.kind === "code-fence") {
        return {
            ...base,
            kind: "code-fence",
            fenceMarker: raw.fenceMarker,
            fenceRemainder: raw.fenceRemainder,
            hasClosingFence: raw.hasClosingFence,
            linePrefix: raw.linePrefix,
        };
    }
    if (raw.kind === "table") return { ...base, kind: "table" };
    if (raw.kind === "list-item" || raw.kind === "blockquote") {
        return {
            ...base,
            kind: raw.kind,
            fences: readContainedFences(raw.kind, raw.lineSpans, end),
        };
    }
    if (raw.kind === "thematic-break") {
        return { ...base, kind: "thematic-break" };
    }
    return { ...base, kind: "paragraph" };
}

/**
 * Fences inside a list item or blockquote, read after the container markup
 * of each line is set aside: the list indent, and the `>` of every quote,
 * nested ones included. A fence that runs to the end of the block ends at
 * `blockEnd`, with the blank lines that follow it.
 */
function readContainedFences(
    kind: "list-item" | "blockquote",
    lineSpans: readonly MarkdownLineType[],
    blockEnd: number,
): MarkdownFenceType[] {
    // A list item's first line always holds its marker.
    const marker =
        kind === "list-item"
            ? (readListMarker(
                  (lineSpans[0] as MarkdownLineType).text,
              ) as ListMarkerType)
            : undefined;

    const fences: MarkdownFenceType[] = [];
    let index = 0;
    while (index < lineSpans.length) {
        const line = lineSpans[index] as MarkdownLineType;
        const isMarkerLine = marker !== undefined && index === 0;
        const prefix = containerPrefix(line.text, marker, isMarkerLine);
        const opening = readFenceOpening(line.text.slice(prefix.length));
        if (opening === undefined) {
            index += 1;
            continue;
        }

        let endIndex = index + 1;
        let hasClosingFence = false;
        while (endIndex < lineSpans.length) {
            const candidate = (lineSpans[endIndex] as MarkdownLineType).text;
            endIndex += 1;
            const inner = candidate.slice(
                containerPrefix(candidate, marker, false).length,
            );
            if (isFenceClosingLine(inner, opening.marker)) {
                hasClosingFence = true;
                break;
            }
        }
        const fenceLines = lineSpans.slice(index, endIndex);
        fences.push({
            start: line.start,
            end:
                endIndex >= lineSpans.length
                    ? blockEnd
                    : (fenceLines[fenceLines.length - 1] as MarkdownLineType)
                          .end,
            lineSpans: fenceLines,
            fenceMarker: opening.marker,
            fenceRemainder: opening.remainder,
            hasClosingFence,
            // A reopened part of a fence that opens after the list marker is
            // indented to the item's content instead of repeating the marker.
            linePrefix:
                (isMarkerLine
                    ? " ".repeat(marker.contentIndent) +
                      prefix.slice(marker.contentStart)
                    : prefix) + opening.indent,
        });
        index = endIndex;
    }
    return fences;
}

/**
 * Container markup before a line's content: the list item's marker on its
 * first line, or up to its content indent on the others, then the `>` of
 * each quote, nested ones included.
 */
function containerPrefix(
    text: string,
    marker: ListMarkerType | undefined,
    isMarkerLine: boolean,
): string {
    let listEnd = 0;
    if (marker !== undefined) {
        listEnd = isMarkerLine
            ? marker.contentStart
            : skipIndent(text, 0, 0, marker.contentIndent).index;
    }
    const quotes = (
        /^(?: {0,3}>[ \t]?)*/.exec(text.slice(listEnd)) as RegExpExecArray
    )[0];
    return text.slice(0, listEnd + quotes.length);
}

/**
 * Index and column after the spaces and tabs from `index`, stopping once
 * `maxColumn` is reached. A tab reaches the next column stop of 4, as in
 * CommonMark.
 */
function skipIndent(
    text: string,
    index: number,
    column: number,
    maxColumn = Number.POSITIVE_INFINITY,
): { index: number; column: number } {
    while (column < maxColumn && isSpaceOrTab(text[index])) {
        column = text[index] === "\t" ? column + 4 - (column % 4) : column + 1;
        index += 1;
    }
    return { index, column };
}
