import { splitLines } from "@sgx4u/string";
import {
    findLastCodeFences,
    readAutolink,
    readCodeSpan,
    readHtmlInline,
} from "../utils/inline-tokens.util.js";
import type { SearchesType } from "../utils/inline-tokens.util.js";
import {
    createLinkTargetState,
    readLinkTarget,
} from "../utils/link-target.util.js";
import {
    normalizeLinkLabel,
    readLinkAddresses,
} from "../utils/link-label.util.js";
import { createExpansionBudget } from "../utils/expansion-budget.util.js";
import type { ExpansionBudgetType } from "../utils/expansion-budget.util.js";
import {
    findTomlFrontMatterEnd,
    findYamlFrontMatterEnd,
} from "../utils/markdown-block.util.js";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type {
    MarkdownBlocksType,
    MarkdownSegmentType,
} from "../utils/markdown-blocks.util.js";
import {
    applyEdits,
    createOffsetReader,
    findLineOffsets,
    findPosition,
} from "../utils/markdown-source.util.js";
import type { EditType, PositionType } from "../utils/markdown-source.util.js";

/** A line that holds only `\[`, after quote and list marks. */
const openingLineExpression =
    /^[ \t]*(?:>[ \t]*)*(?:(?:[-+*]|\d{1,9}[.)])[ \t]+)?\\\[[ \t]*$/;

/** A line that holds only `\]`, after quote marks. */
const closingLineExpression = /^[ \t>]*\\\][ \t]*$/;

/** A line that ends display math that is not closed: empty, or a fence. */
const stopLineExpression = /^[ \t>]*(?:$|```|~~~)/;

/** The lines of text that are read together. */
type ProseType = {
    segments: MarkdownSegmentType[];
    /** What starts a line added to it, or `undefined` when none can be. */
    linePrefix: string | undefined;
};

/** A pair of delimiters in the text of a block. */
type PairType = { open: number; close: number; isDisplay: boolean };

/** What the passes over one document share. */
type DocumentType = {
    markdown: string;
    lineBreak: string;
    offsetOf: (position: PositionType) => number;
    /** The labels of the link definitions, as they are compared. */
    labels: ReadonlyMap<string, string>;
    /** What the quote marks and indent of added lines may add. */
    budget: ExpansionBudgetType;
};

/**
 * Rewrites the LaTeX delimiters `\(…\)` and `\[…\]` of a Markdown document as
 * `$…$` and `$$…$$`, which `remark-math` and other math plugins read.
 *
 * Models often write the first form, and CommonMark shows it as plain
 * brackets. Code, link addresses, link definitions, HTML and front matter are
 * left as they are, and so is everything else in the document. `\(x\)`
 * becomes `$x$`, without the spaces inside it. `\[x\]` becomes `$$x$$` in the
 * middle of a line. Where it stands on lines of its own, or spans lines,
 * each `$$` gets its own line with the quote marks and list indent, which
 * renderers show as display math. A heading or a table cell stays one line,
 * and so does a pair once the quote marks and indents of the added lines would
 * add more characters than the document has, and more than 100,000.
 *
 * A pair is read within one paragraph, heading or table cell, so a delimiter
 * without its partner stays, which suits a reply that is still arriving. Only
 * `\[` and `\]` on lines of their own may hold lines that Markdown reads as a
 * list or a heading, and no empty line. Those two are found line by line, so
 * they are rewritten also in inline code that runs over several lines. A pair
 * around nothing or around a backtick stays, and `\\(` is a backslash and a
 * bracket. Every other `\[…\]` is read as math, also where it was meant to
 * show brackets, except one that is the whole text of a link. A link label
 * with a definition that is only such a pair stays too.
 *
 * A `$` in the text is not changed, so a price such as `$5` can start math if
 * the renderer reads single dollars. Turn that off in the renderer, or write
 * the price as `\$5`, when this matters. Nothing throws and no input is
 * mutated.
 *
 * @example
 * normalizeMarkdownMath("Let \\(x = 1\\).") // "Let $x = 1$."
 * normalizeMarkdownMath("\\[\ny = x^2\n\\]") // "$$\ny = x^2\n$$"
 * normalizeMarkdownMath("`\\(x\\)` stays") // "`\\(x\\)` stays"
 * @see {@link splitMarkdownBlocks} Cuts a reply into blocks to render.
 */
export function normalizeMarkdownMath(markdown: string): string {
    if (!markdown.includes("\\(") && !markdown.includes("\\[")) {
        return markdown;
    }

    const found = readMarkdownBlocks(markdown);
    const document: DocumentType = {
        markdown,
        lineBreak: markdown.includes("\r\n") ? "\r\n" : "\n",
        offsetOf: createOffsetReader(markdown, found.lines),
        labels: readLinkAddresses(found.definitions),
        budget: createExpansionBudget(markdown.length),
    };
    const edits: EditType[] = [];
    const displayRows = replaceDisplayLines(document, found, edits);
    for (const prose of listProse(document, found, displayRows)) {
        replaceInProse(document, prose, edits);
    }

    return applyEdits(markdown, edits);
}

/**
 * Replaces each `\[` and `\]` that stand on lines of their own, and returns
 * the rows from one to the other.
 */
function replaceDisplayLines(
    { markdown, offsetOf }: DocumentType,
    { blocks, lines }: MarkdownBlocksType,
    edits: EditType[],
): Set<number> {
    const literalRows = new Set<number>();
    for (const block of blocks) {
        if (
            block.kind === "fence" ||
            block.kind === "indented" ||
            block.kind === "html"
        ) {
            for (const { row } of block.segments) literalRows.add(row);
        }
    }

    const written = splitLines(markdown.replace(/^\uFEFF/, ""));
    const first =
        findYamlFrontMatterEnd(lines) || findTomlFrontMatterEnd(lines);
    const displayRows = new Set<number>();
    let opening: number | undefined;
    for (let row = first; row < lines.length; row += 1) {
        const line = lines[row]!;
        const isLiteral = literalRows.has(row);
        if (!isLiteral && openingLineExpression.test(line)) {
            opening = row;
        } else if (stopLineExpression.test(line)) {
            opening = undefined;
        } else if (
            opening !== undefined &&
            !isLiteral &&
            closingLineExpression.test(line)
        ) {
            for (const [at, mark] of [
                [opening, "\\["],
                [row, "\\]"],
            ] as const) {
                const column = written[at]!.lastIndexOf(mark);
                // Column 0 is never inside a widened tab.
                const start = offsetOf({ row: at, column: 0 }) + column;
                edits.push({ start, end: start + 2, text: "$$" });
            }

            for (let inner = opening; inner <= row; inner += 1) {
                displayRows.add(inner);
            }

            opening = undefined;
        }
    }

    return displayRows;
}

/** The text of the document that can hold inline math. */
function listProse(
    { markdown, offsetOf }: DocumentType,
    { blocks }: MarkdownBlocksType,
    displayRows: ReadonlySet<number>,
): ProseType[] {
    const prose: ProseType[] = [];
    for (const block of blocks) {
        if (block.kind === "table") {
            for (const row of [block.header, ...block.rows]) {
                for (const cell of row) {
                    if (displayRows.has(cell.row)) continue;
                    prose.push({ segments: [cell], linePrefix: undefined });
                }
            }

            continue;
        }
        if (block.kind !== "paragraph" && block.kind !== "heading") continue;
        const head = block.segments[0];
        if (head === undefined) continue;
        const before = markdown.slice(
            offsetOf({ row: head.row, column: 0 }),
            offsetOf(head),
        );
        const linePrefix =
            block.kind === "heading"
                ? undefined
                : before.replace(/[^> \t]/g, " ");
        let segments: MarkdownSegmentType[] = [];
        for (const segment of block.segments) {
            if (!displayRows.has(segment.row)) {
                segments.push(segment);
                continue;
            }
            if (segments.length > 0) prose.push({ segments, linePrefix });
            segments = [];
        }

        if (segments.length > 0) prose.push({ segments, linePrefix });
    }

    return prose;
}

/** Replaces the delimiters of the pairs in one piece of text. */
function replaceInProse(
    { lineBreak, offsetOf, labels, budget }: DocumentType,
    { segments, linePrefix }: ProseType,
    edits: EditType[],
): void {
    const text = segments.map((segment) => segment.text).join("\n");
    const offsets = findLineOffsets(text);
    const add = (from: number, to: number, replacement: string): void => {
        const start = offsetOf(findPosition(offsets, segments, from));
        const end = offsetOf(findPosition(offsets, segments, to));
        edits.push({ start, end, text: replacement });
    };
    const added = `${lineBreak}${linePrefix ?? ""}`;

    let previousEnd: number | undefined;
    for (const { open, close, isDisplay } of findPairs(text, labels)) {
        // The `$` of two pairs that touch would be read as one run.
        const gap = open === previousEnd ? " " : "";
        previousEnd = close + 2;
        if (!isDisplay) {
            const inner = skipSpaces(text, open + 2, 1);
            add(open, inner, `${gap}$`);
            // A space after a backslash is a LaTeX command, so it stays.
            const last = skipSpaces(text, close, -1);
            add(text.charAt(last - 1) === "\\" ? close : last, close + 2, "$");
            continue;
        }

        const before = skipSpaces(text, open, -1);
        const after = skipSpaces(text, open + 2, 1);
        const beforeEnd = skipSpaces(text, close, -1);
        const afterEnd = skipSpaces(text, close + 2, 1);
        const startsLine = isLineEdge(text, before - 1);
        const endsLine = isLineEdge(text, afterEnd);
        const spansLines = text.slice(open, close).includes("\n");
        const isBrokenAfter = !isLineEdge(text, after);
        const isBrokenBefore = !isLineEdge(text, beforeEnd - 1);
        const addedLines = [
            !startsLine,
            isBrokenAfter,
            isBrokenBefore,
            !endsLine,
        ].filter(Boolean).length;
        if (
            linePrefix === undefined ||
            (!spansLines && !(startsLine && endsLine)) ||
            !budget.take(addedLines * linePrefix.length)
        ) {
            add(open, open + 2, `${gap}$$`);
            add(close, close + 2, "$$");
            continue;
        }

        add(
            before,
            after,
            `${startsLine ? "" : added}$$${isBrokenAfter ? added : ""}`,
        );
        add(
            beforeEnd,
            endsLine ? close + 2 : afterEnd,
            `${isBrokenBefore ? added : ""}$$${endsLine ? "" : added}`,
        );
    }
}

/**
 * The pairs of delimiters in the text of a block, outside code, HTML,
 * autolinks and link addresses.
 */
function findPairs(
    text: string,
    labels: ReadonlyMap<string, string>,
): PairType[] {
    const pairs: PairType[] = [];
    const lastCodeFences = findLastCodeFences(text);
    const searches: SearchesType = new Map();
    const targets = createLinkTargetState(text);
    let brackets = 0;
    let index = 0;
    while (index < text.length) {
        const character = text.charAt(index);
        if (character === "`") {
            index = readCodeSpan(text, index, lastCodeFences).end;
            continue;
        }
        if (character === "<") {
            index =
                readAutolink(text, index)?.next ??
                readHtmlInline(text, index, searches) ??
                index + 1;
            continue;
        }
        if (character === "[") brackets += 1;
        if (character === "]" && brackets > 0) {
            brackets -= 1;
            const target = readLinkTarget(text, index + 1, targets);
            index = target?.next ?? index + 1;
            continue;
        }
        if (character !== "\\") {
            index += 1;
            continue;
        }

        const next = text.charAt(index + 1);
        if (next !== "(" && next !== "[") {
            index += 2;
            continue;
        }

        const close = findClosing(text, index + 2, next === "(" ? ")" : "]");
        if (
            close === undefined ||
            isWholeLink(text, index, close + 2, labels) ||
            text.slice(index + 2, close).trim() === ""
        ) {
            index += 2;
            continue;
        }

        pairs.push({ open: index, close, isDisplay: next === "[" });
        index = close + 2;
    }

    return pairs;
}

/**
 * Index of the `\` that closes a delimiter, or `undefined`. The search ends
 * at a backtick or at another opening delimiter, so no text is read twice.
 */
function findClosing(
    text: string,
    from: number,
    closer: string,
): number | undefined {
    let index = from;
    while (index < text.length) {
        const character = text.charAt(index);
        if (character === "`") return undefined;
        if (character !== "\\") {
            index += 1;
            continue;
        }

        const next = text.charAt(index + 1);
        if (next === closer) return index;
        if (next === "(" || next === "[") return undefined;
        index += 2;
    }

    return undefined;
}

/**
 * Whether the pair from `open` to `end` is all there is between the brackets
 * of a link: a shortcut or collapsed reference, or `[\[…\]]` in front of an
 * address or a label.
 */
function isWholeLink(
    text: string,
    open: number,
    end: number,
    labels: ReadonlyMap<string, string>,
): boolean {
    if (text.charAt(open - 1) !== "[" || text.charAt(end) !== "]") return false;
    if (labels.has(normalizeLinkLabel(text.slice(open, end)))) return true;
    const after = text.charAt(end + 1);

    return text.charAt(open + 1) === "[" && (after === "(" || after === "[");
}

/**
 * The index after the spaces and tabs that start at `index`, or with `-1`
 * the index where those that end there start.
 */
function skipSpaces(text: string, index: number, direction: 1 | -1): number {
    const offset = direction === 1 ? 0 : -1;
    let end = index;
    while (
        text.charAt(end + offset) === " " ||
        text.charAt(end + offset) === "\t"
    ) {
        end += direction;
    }

    return end;
}

/** Whether `index` is outside the text or at a line break. */
function isLineEdge(text: string, index: number): boolean {
    return index < 0 || index >= text.length || text.charAt(index) === "\n";
}
