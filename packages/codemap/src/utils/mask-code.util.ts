/**
 * Blanks out the code in Markdown: fenced blocks, indented blocks and inline
 * code spans become spaces, so a search for links or headings never finds one
 * that is only quoted. Blocks are read as CommonMark reads them: quotes, list
 * items and footnotes hold blocks of their own, and a code span stays inside
 * one paragraph, heading or table cell.
 */
export function maskCode(markdown: string): string {
    const lines = markdown.split("\n");
    const state: BlockStateType = {
        lines,
        containers: [],
        fence: undefined,
        htmlEnd: undefined,
        isTable: false,
        paragraph: [],
        code: [],
        texts: [],
    };
    for (const [index, line] of lines.entries()) {
        readLine(state, index, line.replace(/\r$/u, ""));
    }

    endText(state);

    const spans = state.texts.flatMap((text) => findCodeSpans(lines, text));

    return blank(lines, [...state.code, ...spans]).join("\n");
}

/** A part of one line, from one offset to another. */
type RangeType = { line: number; from: number; to: number };

/** A quote, or a list item or footnote whose text starts `width` columns in. */
type ContainerType = { width: number | undefined };

type BlockStateType = {
    lines: readonly string[];
    containers: ContainerType[];

    /** The run of marks that opened the fenced block being read. */
    fence: string | undefined;

    /** What ends the HTML block being read. */
    htmlEnd: RegExp | undefined;
    isTable: boolean;

    /** The lines of the paragraph being read. */
    paragraph: RangeType[];

    /** What is code as a block. */
    code: RangeType[];

    /** The pieces of text a code span can be in; it cannot leave its piece. */
    texts: RangeType[][];
};

const QUOTE = /^>[ \t]?/u;
const FOOTNOTE = /^\[\^[^\]\s]*\]:[ \t]*/u;
const ITEM = /^([-*+]|(\d{1,9})[.)])(?:[ \t]+|$)/u;
/** An opening or closing fence: its run of marks and what follows. */
const FENCE = /^(`{3,}|~{3,})(.*)$/u;
const ATX_HEADING = /^#{1,6}(?:[ \t]|$)/u;
const THEMATIC_BREAK = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/u;
const SETEXT_LINE = /^(?:=+|-+)[ \t]*$/u;
const TABLE_DELIMITER =
    /^(?=.*\|)\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/u;

/** The HTML blocks: what starts one and what ends it. */
const HTML_BLOCKS: readonly (readonly [RegExp, RegExp])[] = [
    [
        /^<(?:pre|script|style|textarea)(?=[\s>]|$)/iu,
        /<\/(?:pre|script|style|textarea)>/iu,
    ],
    [/^<!--/u, /-->/u],
    [
        /^<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?=\s|\/?>|$)/iu,
        /^[ \t]*$/u,
    ],
];
/** Any other tag alone on its line, which cannot interrupt a paragraph. */
const LONE_TAG =
    /^<(?:\/[a-z][a-z0-9-]*\s*|[a-z][a-z0-9-]*(?:\s+[a-z_:][\w.:-]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)*\s*\/?)>[ \t]*$/iu;

/** Where the next character of a line that is not a space or a tab is. */
type PlaceType = { at: number; column: number };

/** Puts a line in its containers, then reads what is left of it as a block. */
function readLine(state: BlockStateType, index: number, line: string): void {
    const { matched, start } = matchContainers(state, line);
    let place = start;
    let text = skipSpace(line, place);
    const isInside = matched === state.containers.length;
    // A paragraph goes on in a line that left out its quote or item marks.
    if (
        !isInside &&
        state.htmlEnd === undefined &&
        state.paragraph.length > 0 &&
        text.at < line.length &&
        !startsBlock(line.slice(text.at), text.column - place.column)
    ) {
        state.paragraph.push({ line: index, from: text.at, to: line.length });
        return;
    }
    if (!isInside) {
        endBlocks(state);
        state.containers.length = matched;
    }

    if (state.fence === undefined && state.htmlEnd === undefined) {
        place = openContainers(state, line, place);
        text = skipSpace(line, place);
    }

    readBlock(state, {
        index,
        line,
        from: place.at,
        at: text.at,
        indent: text.column - place.column,
    });
}

/** How many of the open containers a line is in, and where its text in them starts. */
function matchContainers(
    state: BlockStateType,
    line: string,
): { matched: number; start: PlaceType } {
    let start: PlaceType = {
        at: line.startsWith("\uFEFF") ? 1 : 0,
        column: 0,
    };
    let matched = 0;
    for (const { width } of state.containers) {
        const text = skipSpace(line, start);
        if (width === undefined) {
            const quote =
                text.column - start.column < 4
                    ? QUOTE.exec(line.slice(text.at))
                    : null;
            if (quote === null) {
                break;
            }

            start = {
                at: text.at + quote[0].length,
                column: text.column + quote[0].length,
            };
        } else if (text.at === line.length) {
            start = text;
        } else if (text.column - start.column >= width) {
            const end = start.column + width;
            while (start.column < end) {
                start = {
                    at: start.at + 1,
                    column:
                        line[start.at] === "\t"
                            ? start.column + 4 - (start.column % 4)
                            : start.column + 1,
                };
            }
        } else {
            break;
        }

        matched += 1;
    }

    return { matched, start };
}

/** The place of the next character after spaces and tabs. */
function skipSpace(line: string, { at, column }: PlaceType): PlaceType {
    let next = { at, column };
    while (line[next.at] === " " || line[next.at] === "\t") {
        next = {
            at: next.at + 1,
            column:
                line[next.at] === "\t"
                    ? next.column + 4 - (next.column % 4)
                    : next.column + 1,
        };
    }

    return next;
}

/** Whether text starts a block that ends a paragraph. */
function startsBlock(text: string, indent: number): boolean {
    return (
        indent < 4 &&
        (QUOTE.test(text) ||
            ITEM.test(text) ||
            FOOTNOTE.test(text) ||
            ATX_HEADING.test(text) ||
            THEMATIC_BREAK.test(text) ||
            readFence(text) !== undefined ||
            HTML_BLOCKS.some(([start]) => start.test(text)))
    );
}

/** The run of marks that opens a fenced block, when the text does. */
function readFence(text: string): string | undefined {
    const [, run = "", rest = ""] = FENCE.exec(text) ?? [];

    return run === "" || (run.startsWith("`") && rest.includes("`"))
        ? undefined
        : run;
}

/** Opens the quotes, list items and footnotes a line starts. */
function openContainers(
    state: BlockStateType,
    line: string,
    start: PlaceType,
): PlaceType {
    let place = start;
    for (;;) {
        const text = skipSpace(line, place);
        const indent = text.column - place.column;
        const rest = line.slice(text.at);
        if (indent >= 4 || THEMATIC_BREAK.test(rest)) {
            return place;
        }

        const quote = QUOTE.exec(rest);
        const footnote = FOOTNOTE.exec(rest);
        const item = ITEM.exec(rest);
        let length: number;
        let width: number | undefined;
        if (quote !== null) {
            length = quote[0].length;
        } else if (footnote !== null) {
            length = footnote[0].length;
            width = 4;
        } else if (item !== null) {
            const [whole, mark = "", number] = item;
            const isEmpty = whole.length === rest.length;
            // Only a list with text, numbered from 1, ends a paragraph.
            if (
                state.paragraph.length > 0 &&
                (isEmpty || (number !== undefined && number !== "1"))
            ) {
                return place;
            }

            // Past four spaces, the text of the item is an indented block.
            const spaces = whole.length - mark.length;
            length =
                isEmpty || spaces > 4
                    ? mark.length + Math.min(spaces, 1)
                    : whole.length;
            width = indent + (isEmpty ? mark.length + 1 : length);
        } else {
            return place;
        }

        endBlocks(state);
        state.containers.push({ width });
        place = { at: text.at + length, column: text.column + length };
    }
}

/** Ends every block that a new container, or leaving one, cuts off. */
function endBlocks(state: BlockStateType): void {
    endText(state);
    state.fence = undefined;
    state.htmlEnd = undefined;
}

/**
 * Reads what is left of a line after its containers, and keeps what is code.
 */
function readBlock(
    state: BlockStateType,
    options: {
        index: number;
        line: string;
        from: number;
        at: number;
        indent: number;
    },
): void {
    const { index, line, from, at, indent } = options;
    const rest = line.slice(at);
    const whole = { line: index, from, to: line.length };
    const range = { line: index, from: at, to: line.length };

    if (state.fence !== undefined) {
        const [, run = "", after = ""] = FENCE.exec(rest) ?? [];
        if (indent < 4 && run.startsWith(state.fence) && after.trim() === "") {
            state.fence = undefined;
        }

        state.code.push(whole);
        return;
    }
    if (state.htmlEnd !== undefined) {
        readHtmlLine(state, rest, range);
        return;
    }
    if (rest === "") {
        endText(state);
        return;
    }
    if (indent >= 4) {
        if (state.paragraph.length > 0) {
            state.paragraph.push(range);
        } else {
            endText(state);
            state.code.push(whole);
        }

        return;
    }

    const fence = readFence(rest);
    const html =
        HTML_BLOCKS.find(([start]) => start.test(rest)) ??
        (state.paragraph.length === 0 && LONE_TAG.test(rest)
            ? HTML_BLOCKS.at(-1)
            : undefined);
    if (fence !== undefined) {
        endText(state);
        state.fence = fence;
        state.code.push(whole);
    } else if (ATX_HEADING.test(rest)) {
        endText(state);
        state.texts.push([range]);
    } else if (html !== undefined) {
        endText(state);
        state.htmlEnd = html[1];
        readHtmlLine(state, rest, range);
    } else if (
        THEMATIC_BREAK.test(rest) ||
        (state.paragraph.length > 0 && SETEXT_LINE.test(rest))
    ) {
        endText(state);
    } else if (!readTableLine(state, rest, range)) {
        state.paragraph.push(range);
    }
}

/**
 * Reads a line of an HTML block. Backticks outside a comment are still read as
 * code, as their writer meant them.
 */
function readHtmlLine(
    state: BlockStateType,
    text: string,
    range: RangeType,
): void {
    if (state.htmlEnd?.source !== "-->") {
        state.paragraph.push(range);
    }
    if (state.htmlEnd?.test(text) === true) {
        endText(state);
        state.htmlEnd = undefined;
    }
}

/** Takes a line of a table, each cell of which is text of its own. */
function readTableLine(
    state: BlockStateType,
    text: string,
    range: RangeType,
): boolean {
    if (!state.isTable) {
        const header = state.paragraph.at(-1);
        if (header === undefined || !TABLE_DELIMITER.test(text)) {
            return false;
        }

        state.paragraph.pop();
        endText(state);
        state.isTable = true;
        const written = state.lines[header.line] as string;
        state.texts.push(
            ...splitCells(written.slice(header.from, header.to), header),
        );
        return true;
    }

    state.texts.push(...splitCells(text, range));

    return true;
}

/** The cells of a table row, each as a piece of text. */
function splitCells(text: string, { line, from }: RangeType): RangeType[][] {
    return [...text.matchAll(/(?:\\.|[^\\|])+/gu)].map((cell) => [
        {
            line,
            from: from + cell.index,
            to: from + cell.index + cell[0].length,
        },
    ]);
}

/** Ends the paragraph or table being read. */
function endText(state: BlockStateType): void {
    if (state.paragraph.length > 0) {
        state.texts.push(state.paragraph);
        state.paragraph = [];
    }

    state.isTable = false;
}

/** The code spans of one piece of text, which may run over several lines. */
function findCodeSpans(
    lines: readonly string[],
    ranges: readonly RangeType[],
): RangeType[] {
    const runs = ranges.flatMap(({ line, from, to }) =>
        [...(lines[line] as string).slice(from, to).matchAll(/`+/gu)].map(
            (run) => ({
                line,
                from: from + run.index,
                length: run[0].length,
            }),
        ),
    );
    // For each length, the runs that have it, the last one first.
    const closers = new Map<number, number[]>();
    for (let at = runs.length - 1; at >= 0; at -= 1) {
        const { length } = runs[at] as (typeof runs)[number];
        const same = closers.get(length);
        if (same === undefined) {
            closers.set(length, [at]);
        } else {
            same.push(at);
        }
    }

    const spans: RangeType[] = [];
    for (let at = 0; at < runs.length; at += 1) {
        const open = runs[at] as (typeof runs)[number];
        // A backslash takes the first backtick of a run as a plain character.
        const escaped = isEscaped(lines[open.line] as string, open.from)
            ? 1
            : 0;
        const same = closers.get(open.length - escaped) ?? [];
        while ((same.at(-1) ?? Infinity) <= at) {
            same.pop();
        }

        const end = same.at(-1);
        if (open.length === escaped || end === undefined) {
            continue;
        }

        const close = runs[end] as (typeof runs)[number];
        for (const { line, from, to } of ranges) {
            if (line >= open.line && line <= close.line) {
                spans.push({
                    line,
                    from: line === open.line ? open.from + escaped : from,
                    to: line === close.line ? close.from + close.length : to,
                });
            }
        }

        at = end;
    }

    return spans;
}

/** Whether an odd number of backslashes stands before a character. */
function isEscaped(line: string, at: number): boolean {
    let count = 0;
    while (line[at - 1 - count] === "\\") {
        count += 1;
    }

    return count % 2 === 1;
}

/** The lines with those parts turned into spaces. */
function blank(
    lines: readonly string[],
    ranges: readonly RangeType[],
): string[] {
    const result = [...lines];
    for (const { line, from, to } of ranges) {
        const text = result[line] as string;
        result[line] =
            text.slice(0, from) +
            toSpaces(text.slice(from, to)) +
            text.slice(to);
    }

    return result;
}

/** Blanks HTML comments, which a page's reader never sees. */
export function maskComments(text: string): string {
    const parts: string[] = [];
    let position = 0;
    for (;;) {
        const open = text.indexOf("<!--", position);
        if (open === -1) {
            break;
        }

        const close = text.indexOf("-->", open + 4);
        if (close === -1) {
            // No `-->` follows, so no later `<!--` closes either.
            break;
        }

        parts.push(
            text.slice(position, open),
            toSpaces(text.slice(open, close + 3)),
        );
        position = close + 3;
    }

    parts.push(text.slice(position));

    return parts.join("");
}

/** Text as spaces, with the same length and line breaks. */
function toSpaces(text: string): string {
    return text.replaceAll(/[^\r\n]/gu, (character) =>
        " ".repeat(character.length),
    );
}
