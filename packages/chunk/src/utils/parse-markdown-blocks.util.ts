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
        | { kind: "list-item" }
        | { kind: "blockquote" }
        | { kind: "thematic-break" }
        | { kind: "table" }
        | {
              kind: "code-fence";
              fenceMarker: string;
              fenceRemainder: string;
              hasClosingFence: boolean;
          }
    );

type RawMarkdownBlockType = {
    kind: MarkdownBlockType["kind"];
    lineSpans: readonly MarkdownLineType[];
    headingLevel: number;
    headingText: string;
    fenceMarker: string;
    fenceRemainder: string;
    hasClosingFence: boolean;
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
    fence: MarkdownFenceBlockType,
): string {
    return `${fence.fenceMarker}${fence.fenceRemainder}${fenceLineBreak(markdown, fence)}`;
}

/** `text` followed by the closing fence line, on a line of its own. */
export function closeFence(
    markdown: string,
    fence: MarkdownFenceBlockType,
    text: string,
): string {
    const lineBreak = fenceLineBreak(markdown, fence);
    const separator = /[\r\n]$/.test(text) ? "" : lineBreak;
    return `${text}${separator}${fence.fenceMarker}${lineBreak}`;
}

type MarkdownFenceBlockType = Extract<
    MarkdownBlockType,
    { kind: "code-fence" }
>;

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
    const markerIndent = listMarkerIndent(first.text);
    if (markerIndent === undefined) return undefined;

    let nextIndex = index + 1;
    while (nextIndex < lines.length) {
        const current = lines[nextIndex] as MarkdownLineType;
        if (isBlankLine(current.text)) {
            const lookAhead = nextContentLine(lines, nextIndex + 1);
            if (lookAhead === undefined) {
                nextIndex = lines.length;
                break;
            }
            if (
                endsListItem(lines[lookAhead] as MarkdownLineType, markerIndent)
            ) {
                break;
            }
            nextIndex += 1;
            continue;
        }
        if (endsListItem(current, markerIndent)) break;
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
function fenceLineBreak(markdown: string, fence: MarkdownFenceBlockType) {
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
    const indent = listMarkerIndent(line.text);
    if (indent !== undefined && indent <= markerIndent) return true;
    if (leadingWhitespaceLength(line.text) > markerIndent) return false;
    if (readFenceOpening(line.text) !== undefined) return true;
    if (readAtxHeading(line) !== undefined) return true;
    if (isThematicBreak(line.text)) return true;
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
    if (listMarkerIndent(line.text) !== undefined) return true;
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
    if (listMarkerIndent(header.text) !== undefined) return false;
    return isTableSeparator(separator.text);
}

function listMarkerIndent(text: string): number | undefined {
    const match = /^([ \t]{0,3})([-*+]|\d{1,9}[.)])[ \t]+/.exec(text);
    if (match === null) return undefined;
    return (match[1] as string).length;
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
export function readFenceOpening(
    text: string,
): { marker: string; remainder: string } | undefined {
    const match = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(text);
    if (match === null) return undefined;
    const marker = match[2] as string;
    const remainder = match[3] as string;
    if (marker.startsWith("`") && remainder.includes("`")) return undefined;
    return { marker, remainder };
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
        };
    }
    if (raw.kind === "table") return { ...base, kind: "table" };
    if (raw.kind === "list-item") return { ...base, kind: "list-item" };
    if (raw.kind === "blockquote") return { ...base, kind: "blockquote" };
    if (raw.kind === "thematic-break") {
        return { ...base, kind: "thematic-break" };
    }
    return { ...base, kind: "paragraph" };
}

function isTableSeparator(text: string): boolean {
    const trimmed = text.trim();
    if (!trimmed.includes("|")) return false;
    const cells = trimmed.replace(/^\|/, "").replace(/\|$/, "").split("|");
    return (
        cells.length > 0 &&
        cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()))
    );
}

function leadingWhitespaceLength(text: string): number {
    return (/^[ \t]*/.exec(text) as RegExpExecArray)[0].length;
}
