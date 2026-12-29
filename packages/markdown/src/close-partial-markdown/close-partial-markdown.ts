import { bareAddressSource } from "../utils/address.util.js";
import {
    findLastCodeFences,
    readLabel,
    readCodeSpan,
    readHtmlInline,
} from "../utils/inline-tokens.util.js";
import type { SearchesType } from "../utils/inline-tokens.util.js";
import {
    normalizeLinkLabel,
    readLinkAddresses,
} from "../utils/link-label.util.js";
import {
    createLinkTargetState,
    readLinkTarget,
} from "../utils/link-target.util.js";
import type { LinkTargetStateType } from "../utils/link-target.util.js";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type {
    MarkdownBlocksType,
    MarkdownBlockType,
    MarkdownSegmentType,
} from "../utils/markdown-blocks.util.js";
import { createOffsetReader } from "../utils/markdown-source.util.js";
import { canPair, readRun } from "../utils/strip-inline-markdown.util.js";
import type { DelimiterRunType } from "../utils/strip-inline-markdown.util.js";

/** A bare address, an angle bracket one or a tag, whose `_` and `*` are text. */
const addressExpression = /* @__PURE__ */ (() =>
    new RegExp(
        `${/<[a-z][a-z\d+.-]*:[^\s<>]*>|<\/?[a-z][a-z\d-]*(?=[\s/>])[^<>]*>|<[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d-]+(?:\.[a-z\d-]+)*>/.source}|${bareAddressSource}`,
        "iuy",
    ))();

/** The start of an inline address between `<` and `>`. */
const angleExpression = /\(\s*</y;

const spaceExpression = /^\s?$/u;
const punctuationExpression = /^[\p{P}\p{S}]$/u;
const wordExpression = /^[\p{L}\p{N}]$/u;
/** Punctuation that opens, such as `(`, `「` and `“`. */
const openingExpression = /^[\p{Ps}\p{Pi}]$/u;
/** Text written without spaces, so a mark can stand right after a word. */
const unspacedExpression =
    /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]$/u;
/** What can follow a run that ends a path, such as the `.` or `,` of a list. */
const afterPathExpression =
    /^(?:$|[\s/._*~,;:!?"'。、，：；！？।॥%…\p{Pd}\p{Ps}\p{Pe}\p{Pf}])/u;
/** Korean, where a particle follows the marked word with no space. */
const hangulExpression = /^\p{scx=Hangul}$/u;

/** Math between two `$`, with no space inside them, as math plugins read it. */
const dollarMathExpression =
    /\$(?![\s$])(?:\\[^`]|[^\\$`])*(?<!\s)\$(?![\p{L}\p{N}$])/uy;

/** An emphasis or strikethrough mark that is still open. */
type MarkType = {
    /** The whole run, which decides what can close it. */
    run: DelimiterRunType;
    /** Markers that are not closed yet. */
    left: number;
    /** Offset of the run. */
    start: number;
    /** Offset after the run. */
    end: number;
};

/** What one read of the inline markup of a block found. */
type InlineStateType = {
    marks: MarkType[];
    /** How many of the open marks have each kind of run. */
    kinds: Map<string, { run: DelimiterRunType; count: number }>;
    /**
     * Runs that could not open for the punctuation after them, as in
     * `は**「`, so that the run that pairs with one opens nothing.
     * The value is whether the run is likely to mark up a path, such as a
     * bold `/help`, and not to be part of a file pattern.
     */
    unopened: Map<string, boolean>;
    /** Offsets of the `[` and `![` that are not closed. */
    brackets: { start: number; marks: number; changes: number }[];
    /** Takes back each change to `marks` and `unopened`, the last one first. */
    changes: (() => void)[];
    /** What the reads of link addresses share. */
    targets: LinkTargetStateType;
    /** Offsets of the characters to remove. */
    removed: Set<number>;
    /** Where the text is cut off. */
    end: number;
    /** What closes an open code span. */
    code: string;
    /** The label an unfinished link is reduced to stays before this. */
    tail: number;
    /** The labels the document defines, as they are compared. */
    labels: ReadonlyMap<string, string>;
};

/**
 * Closes the Markdown that a text cut off in the middle leaves open, so a
 * reply can be shown while it streams.
 *
 * An open code fence is closed, and a closing fence that is half written is
 * completed. In the last paragraph, list item, heading or table cell, open
 * bold, italic, strikethrough and code get their closing marks, a mark with
 * nothing after it yet is removed, also right after Chinese, Japanese, Thai or
 * another script written without spaces unless it is `_`, a link whose address
 * is not finished keeps only its label, and an unfinished image is removed.
 * So is a single `-` or `=` that ends the text on a line of its own under a
 * paragraph, which would show the paragraph as a heading.
 * Code, quotes and lists are read as CommonMark reads them. Markers in code,
 * front matter, HTML blocks, comments and tags, link definitions and addresses
 * are left alone, and so are `snake_case`, `2 * 3`, `*.ts`, a path with marks
 * such as `src/**\/*.ts`, `pages/_app.tsx` or `file.*,`, also inside marks, as
 * in `**\/api (v1)**`, and a single `~`. A `*` between two letters is text, as
 * in `a*b`, but next to Chinese, Japanese, Korean or Thai it is emphasis. A
 * byte order mark stays at the start. Markdown with every mark paired comes
 * back as it is, also where CommonMark shows the marks as text for the
 * punctuation beside them, as in `**注意：**これは`, apart from rare forms such as
 * `x*C++*`, or a literal mark inside marks of the same kind, as in `***.ts**`.
 * A mark with no partner is read as one still being written, so a finished
 * text whose last block holds a literal one, such as `a [ b` or `f(*args)`,
 * changes too. Nothing throws.
 *
 * Marks in math are left alone as well, as in `$x^*$`: between `$`, `$$`,
 * `\(` and `\)`, or `\[` and `\]`, within one block. Math that starts with
 * `$$`, `\(` or `\[` may still be open.
 *
 * @decision A single `-` or `=` under the last paragraph is removed although CommonMark reads a heading there, because in a reply that streams it is mostly the start of a list.
 * @decision Marks after a single `$` that nothing closes are still closed, because such a `$` is often a price.
 *
 * @example
 * closePartialMarkdown("This is **bol") // "This is **bol**"
 * closePartialMarkdown("Run `npm te") // "Run `npm te`"
 * closePartialMarkdown("```js\nconst a") // "```js\nconst a\n```"
 * closePartialMarkdown("See [the docs](https://exa") // "See the docs"
 * closePartialMarkdown("snake_case and 2 * 3") // "snake_case and 2 * 3"
 * closePartialMarkdown("The best $x^*$ is **ne") // "The best $x^*$ is **ne**"
 * @see {@link extractCodeBlocks} Reads the code of a reply that was cut off.
 * @see {@link stripMarkdown} Returns the plain text of a Markdown document.
 */
export function closePartialMarkdown(text: string): string {
    const mark = text.startsWith("\uFEFF") ? "\uFEFF" : "";

    return `${mark}${closeText(text.slice(mark.length))}`;
}

/** The text without a byte order mark, with its open Markdown closed. */
function closeText(text: string): string {
    const found = readMarkdownBlocks(text);
    const offsetOf = createOffsetReader(text, found.lines);
    if (found.openFence !== undefined) {
        return closeFence(text, found, offsetOf);
    }

    const block = found.blocks.at(-1);
    // Code and HTML hold no Markdown.
    if (
        block === undefined ||
        (block.kind !== "paragraph" &&
            block.kind !== "heading" &&
            block.kind !== "table")
    ) {
        return text;
    }

    const segments = readTextSegments(block);
    const first = segments[0];
    const last = segments.at(-1);
    if (first === undefined || last === undefined) return text;
    // Only the underline of a setext heading may follow the block.
    const isUnderlined =
        block.kind === "heading" &&
        !/# *$/.test(found.lines[first.row]!.slice(0, first.column));
    if (last.row !== found.lines.length - (isUnderlined ? 2 : 1)) return text;

    const isRow = block.kind === "table" || last.text.startsWith("|");
    const start = offsetOf(isRow ? { row: last.row, column: 0 } : first);
    // The closing `#` marks and the underline of a heading stay after it.
    const end =
        block.kind === "heading"
            ? offsetOf({
                  row: last.row,
                  column: last.column + last.text.length,
              })
            : text.length;

    const labels = readLinkAddresses(found.definitions);
    const closed = closeInline(text.slice(start, end), isRow, labels);
    const after = text.slice(end);
    // One `-` or `=` is more likely the start of a list or of a longer line.
    const kept = isUnderlined
        ? after.replace(/(?<![-=])[-=][ \t]*$/, "")
        : after;

    return `${text.slice(0, start)}${closed}${kept}`;
}

/** The text with the closing line of its open fence. */
function closeFence(
    text: string,
    { lines, openFence }: MarkdownBlocksType,
    offsetOf: ReturnType<typeof createOffsetReader>,
): string {
    const { marker, row, column, segments } = openFence!;
    const last = segments.at(-1);
    const content = last?.text.trim() ?? "";
    // A closing fence that is half written is not part of the code.
    const isHalf =
        last?.row === lines.length - 1 &&
        !/[\r\n]$/.test(text) &&
        /^ {0,3}\S/.test(last.text) &&
        content.length < marker.length &&
        content === marker.charAt(0).repeat(content.length);
    const body = isHalf
        ? text.slice(0, offsetOf({ row: last.row, column: 0 }))
        : text;
    const gap = /[\r\n]$/.test(body) ? "" : "\n";
    // The quote marks of the opening line, with spaces for its list markers.
    const prefix = lines[row]!.slice(0, column).replace(/[^ >]/g, " ");

    return `${body}${gap}${prefix}${marker}`;
}

/** The lines of a block, or one cell of each line of a table. */
function readTextSegments(
    block: MarkdownBlockType & { kind: "paragraph" | "heading" | "table" },
): MarkdownSegmentType[] {
    if (block.kind !== "table") return block.segments;

    return [block.header, ...block.rows].map((row) => row[0]!);
}

/** The last block with its inline markup closed. */
function closeInline(
    block: string,
    isRow: boolean,
    labels: ReadonlyMap<string, string>,
): string {
    const from = isRow ? findLastCell(block) : 0;
    const state = readInline(block, from, labels);
    dropBrackets(block, state);
    dropLoneBackslash(block, state);
    dropEmptyMarks(block, state);
    const open = state.marks.filter((mark) => mark.start < state.end);
    const closers =
        state.code +
        open
            .reverse()
            .map((mark) => mark.run.marker.repeat(mark.left))
            .join("");

    let body = "";
    let copied = 0;
    for (const index of [...state.removed].sort((a, b) => a - b)) {
        if (index >= state.end) break;
        body += block.slice(copied, index);
        copied = index + 1;
    }

    body += block.slice(copied, state.end);
    // A closing mark after a space would not close.
    const content = body.trimEnd();

    return `${content}${closers}${body.slice(content.length)}`;
}

/** Offset after the last `|` of a table row that no `\` escapes. */
function findLastCell(block: string): number {
    let index = block.lastIndexOf("|");
    while (block.charAt(index - 1) === "\\") {
        index = block.lastIndexOf("|", index - 1);
    }

    return index + 1;
}

/** Reads the block once and collects what is open. */
function readInline(
    block: string,
    from: number,
    labels: ReadonlyMap<string, string>,
): InlineStateType {
    const state: InlineStateType = {
        marks: [],
        kinds: new Map(),
        unopened: new Map(),
        brackets: [],
        changes: [],
        targets: createLinkTargetState(block),
        removed: new Set(),
        end: block.length,
        code: "",
        tail: block.length,
        labels,
    };
    const lastCodeFences = findLastCodeFences(block);
    const searches: SearchesType = new Map();
    let index = from;
    while (index < state.end) {
        const character = block.charAt(index);
        const tagEnd =
            character === "<"
                ? readHtmlInline(block, index, searches)
                : undefined;
        if (tagEnd !== undefined) {
            index = tagEnd;
            continue;
        }

        addressExpression.lastIndex = index;
        const address = /^[<hw]$/i.test(character)
            ? addressExpression.exec(block)?.[0]
            : undefined;
        // A comment that nothing closes runs to the end.
        if (block.startsWith("<!--", index)) index = block.length;
        else if (address !== undefined) index += address.length;
        else if (character === "$") {
            index = findDollarMathEnd(block, index) ?? index + 1;
        } else if (character === "\\") {
            index = findLatexMathEnd(block, index) ?? index + 2;
        } else if (character === "`") {
            index = readCode(block, index, lastCodeFences, state);
        } else if (character === "[" || block.startsWith("![", index)) {
            state.brackets.push({
                start: index,
                marks: state.marks.length,
                changes: state.changes.length,
            });
            index += character === "!" ? 2 : 1;
        } else if (character === "]")
            index = readBracketEnd(block, index, state);
        else if (character === "*" || character === "_" || character === "~") {
            index = readMark(block, index, state);
        } else index += 1;
    }

    return state;
}

/**
 * Offset after the `$…$` or `$$…$$` math at `start`, or `undefined`. A `$$`
 * that nothing closes runs to the end. A single `$` with no partner is text,
 * since it is often a price, and so is a pair with a letter or a digit after
 * it, as in `$5/$6`, or with bold or strikethrough marks in it.
 */
function findDollarMathEnd(block: string, start: number): number | undefined {
    if (block.startsWith("$$", start)) {
        const close = block.indexOf("$$", start + 2);

        return close === -1 ? block.length : close + 2;
    }

    dollarMathExpression.lastIndex = start;
    const math = dollarMathExpression.exec(block)?.[0];

    return math === undefined || /(?<![\^{])(?:\*\*|__|~~)/.test(math)
        ? undefined
        : start + math.length;
}

/**
 * Offset after the `\(…\)` or `\[…\]` math at `start`, or `undefined`. Math
 * that nothing closes runs to the end, unless a plain bracket closes it, as in
 * the escaped `\[link](a.md)`. The search ends at a backtick or at another
 * opening delimiter, so no text is read twice.
 */
function findLatexMathEnd(block: string, start: number): number | undefined {
    const opener = block.charAt(start + 1);
    if (opener !== "(" && opener !== "[") return undefined;
    const closer = opener === "(" ? ")" : "]";
    let depth = 0;
    let isPlainClosed = false;
    for (let index = start + 2; index < block.length; index += 1) {
        const character = block.charAt(index);
        if (character === "`") return undefined;
        if (character === "\\") {
            index += 1;
            const next = block.charAt(index);
            if (next === closer) return index + 1;
            if (next === "(" || next === "[") return undefined;
        } else if (character === opener) depth += 1;
        else if (character === closer) {
            depth -= 1;
            isPlainClosed ||= depth < 0;
        }
    }

    return isPlainClosed ? undefined : block.length;
}

/** Moves past a code span, and notes how to close one that is open. */
function readCode(
    block: string,
    index: number,
    lastCodeFences: ReadonlyMap<number, number>,
    state: InlineStateType,
): number {
    const span = readCodeSpan(block, index, lastCodeFences);
    if (span.content !== undefined) return span.end;

    const length = span.end - index;
    const content = block.slice(span.end).trimEnd();
    if (content === "") {
        state.end = index;
        return block.length;
    }

    let written = 0;
    while (content.charAt(content.length - 1 - written) === "`") written += 1;
    state.code = "`".repeat(written < length ? length - written : length);
    if (written > length) state.code = ` ${state.code}`;

    return block.length;
}

/** Reads a `]` and the address after it, which may not be finished. */
function readBracketEnd(
    block: string,
    index: number,
    state: InlineStateType,
): number {
    const bracket = state.brackets.pop();
    if (bracket === undefined) return index + 1;
    if (isLink(block, bracket.start, index, state)) {
        // A mark in the text of a link pairs with none outside it.
        while (state.changes.length > bracket.changes) state.changes.pop()!();
    }

    // A mark that is open inside a label cannot close outside it.
    const next = block.charAt(index + 1);
    if (next !== "(" && next !== "[") {
        // An image that ends the text with no definition has no address yet.
        if (
            block.charAt(bracket.start) === "!" &&
            block.slice(index + 1, index + 65).trim() === "" &&
            !state.labels.has(
                normalizeLinkLabel(block.slice(bracket.start + 2, index)),
            )
        ) {
            state.end = bracket.start;
            return block.length;
        }

        dropMarks(state, bracket.marks);
        return index + 1;
    }

    const end = findAddressEnd(block, index + 1);
    if (end !== undefined) {
        dropMarks(state, bracket.marks);
        return end;
    }

    if (block.charAt(bracket.start) === "!") state.end = bracket.start;
    else {
        state.removed.add(bracket.start);
        state.end = index;
    }

    return block.length;
}

/**
 * Whether CommonMark reads the brackets at `start` and `end` as a link: an
 * address in `(...)` follows, or the document defines their label.
 */
function isLink(
    block: string,
    start: number,
    end: number,
    { labels, targets }: InlineStateType,
): boolean {
    if (readLinkTarget(block, end + 1, targets) !== undefined) return true;
    if (labels.size === 0) return false;
    const text = block.slice(block.indexOf("[", start) + 1, end);
    const label = readLabel(block, end + 1)?.text ?? "";
    const used = label === "" ? text : label;

    return used.length < 1000 && labels.has(normalizeLinkLabel(used));
}

/** Removes the open marks after the first `count`. */
function dropMarks(state: InlineStateType, count: number): void {
    while (state.marks.length > count) {
        const mark = state.marks.pop()!;
        const kind = state.kinds.get(kindOf(mark.run))!;
        kind.count -= 1;
        state.changes.push(() => {
            state.marks.push(mark);
            kind.count += 1;
        });
    }
}

/**
 * Offset after the `(...)` or `[...]` at `open`, or `undefined` when the text
 * ends before it does.
 */
function findAddressEnd(block: string, open: number): number | undefined {
    const isLabel = block.charAt(open) === "[";
    // A parenthesis between `<` and `>` is part of the address.
    angleExpression.lastIndex = open;
    const from = angleExpression.test(block)
        ? findAngleEnd(block, angleExpression.lastIndex)
        : open;
    if (from === undefined) return undefined;
    let depth = from === open ? 0 : 1;
    let quote = "";
    for (let index = from; index < block.length; index += 1) {
        const character = block.charAt(index);
        if (character === "\\") index += 1;
        else if (quote !== "") {
            if (character === quote) quote = "";
        } else if (isLabel) {
            if (character === "]") return index + 1;
        } else if (
            (character === '"' || character === "'") &&
            /\s/.test(block.charAt(index - 1))
        ) {
            quote = character;
        } else if (character === "(") depth += 1;
        else if (character === ")") {
            depth -= 1;
            if (depth === 0) return index + 1;
        }
    }

    return undefined;
}

/** Offset of the `>` that ends an address, after its `<`. */
function findAngleEnd(block: string, from: number): number | undefined {
    for (let index = from; index < block.length; index += 1) {
        const character = block.charAt(index);
        if (character === "\\") index += 1;
        else if (character === ">") return index;
    }

    return undefined;
}

/** What decides which runs can close `run`. */
function kindOf(run: DelimiterRunType): string {
    return `${run.marker}${String(run.canClose)}${String(run.length % 3)}`;
}

/** Reads a run of `*`, `_` or `~`: it closes open marks or opens one. */
function readMark(
    block: string,
    index: number,
    state: InlineStateType,
): number {
    const whole = readRun(block, index, 0);
    const { marker, length, end } = whole;
    const before = block.charAt(index - 1);
    const after = block.charAt(end);
    const isAtEnd = block.slice(end, end + 64).trim() === "";
    if (marker === "~" && (length > 2 || (length === 1 && !isAtEnd))) {
        return end;
    }

    // Between two parts of a path, as in `src/**/*.ts`, it closes nothing.
    const isAfterSlash = before === "/";
    if (
        isAfterSlash &&
        /^(?:\/|\.[\p{L}\p{N}{])/u.test(block.slice(end, end + 2))
    ) {
        return end;
    }

    let left = length;
    if (canClose(marker, before, after)) {
        while (left > 0 && hasPartner(state, whole, isAtEnd)) {
            const mark = state.marks.at(-1)!;
            if (!canEnd(mark.run, whole, isAtEnd)) {
                dropMarks(state, state.marks.length - 1);
                continue;
            }

            const used = Math.min(mark.left, left);
            mark.left -= used;
            state.changes.push(() => {
                mark.left += used;
            });
            left -= used;
            if (mark.left === 0) dropMarks(state, state.marks.length - 1);
        }
    }
    if (left === 0) return end;
    if (marker === "~" && length === 1) {
        // A `~~` after it would read as `~~~`, which closes nothing.
        if (!hasPartner(state, whole, isAtEnd)) return end;
        state.end = index;

        return block.length;
    }

    const run = block.slice(index, end);
    const isPaths = isPathRun(
        run.slice(-left),
        before,
        block.slice(end, end + 64),
    );
    // Also what a run leaves over, as in `**file.***`.
    if (left === length && isPaired(state, run, before, after) && !isPaths) {
        return end;
    }

    // A path in bold or italic, as `/help` often is in a list of commands.
    const isMarkedPath =
        (isOpeningPlace(before) || isJoined(before)) &&
        /^\/[\p{L}\p{N}]/u.test(block.slice(end, end + 3));
    if (isPaths) {
        // The run that pairs with it, as in `**/api (v1)**`, opens nothing.
        setUnopened(state, run, isMarkedPath);
        // The `_` of `*_test.go` belongs to the same file name.
        const name = /_+(?=[\p{L}\p{N}])/uy;
        name.lastIndex = end;

        return name.test(block) ? name.lastIndex : end;
    }

    if (canOpen(marker, before, after, left)) {
        addMark(state, { run: whole, left, start: end - left, end });
    } else if (
        isAtEnd &&
        left === length &&
        (isOpeningPlace(before) ||
            // A `_` cannot open right after a letter.
            (marker !== "_" &&
                unspacedExpression.test(
                    block.slice(Math.max(0, index - 2), index),
                )))
    ) {
        // A mark with nothing after it yet.
        state.end = index;
        return block.length;
    } else if (
        // Also a `*` before `.` or `/`, as in `*./a.ts is new*`.
        (punctuationExpression.test(after) && !isOpeningPlace(before)) ||
        /^[./]$/.test(after)
    ) {
        setUnopened(state, run, isMarkedPath);
    }

    return end;
}

/** Whether a run can end emphasis, as CommonMark decides it. */
function canClose(marker: string, before: string, after: string): boolean {
    if (spaceExpression.test(before)) return false;
    const isFlanking =
        !punctuationExpression.test(before) ||
        spaceExpression.test(after) ||
        punctuationExpression.test(after);

    return isFlanking && !(marker === "_" && wordExpression.test(after));
}

/** Whether `run` can close one of the open marks. */
function hasPartner(
    state: InlineStateType,
    run: DelimiterRunType,
    isAtEnd: boolean,
): boolean {
    for (const kind of state.kinds.values()) {
        if (kind.count > 0 && canEnd(kind.run, run, isAtEnd)) return true;
    }

    return false;
}

/**
 * Whether `run` can close `opener`. One that ends the text may be the first
 * half of a `**` or `~~`, so there only the marker counts.
 */
function canEnd(
    opener: DelimiterRunType,
    run: DelimiterRunType,
    isAtEnd: boolean,
): boolean {
    return opener.marker === run.marker && (isAtEnd || canPair(opener, run));
}

/**
 * Whether a run that closes nothing is part of a path, a file pattern or an
 * address, as in `src/*`, `**\/*.ts`, `file.*` or `_a@example.com`, and so
 * opens nothing. `rest` is the text after the run.
 */
function isPathRun(run: string, before: string, rest: string): boolean {
    if (/^[\w.+-]*@[a-z\d-]+\.[a-z]/i.test(rest)) return true;
    const after = rest.charAt(0);
    const isNameAfter = !afterPathExpression.test(after);
    // A name after `/`, `#` or `=` is part of it, as in `pages/_app.tsx`,
    // but `and/**or` is bold.
    if (/[/#=]/.test(before)) return !isNameAfter || /^(?:\*|__?)$/.test(run);
    if (before === ".") return !isNameAfter;

    return after === "/" && !wordExpression.test(before);
}

/**
 * Whether a run that closes nothing by CommonMark still ends a pair, and so
 * needs no closing mark: punctuation that does not open stands before it, and
 * the innermost open mark is the same run, as in `**注意：**これ`, or the run
 * that pairs with it could not open, as in `は**「重要」**です`.
 */
function isPaired(
    state: InlineStateType,
    run: string,
    before: string,
    after: string,
): boolean {
    const marker = run.charAt(0);
    const isAfterText =
        punctuationExpression.test(before) && !openingExpression.test(before);
    const mark = state.marks.at(-1);
    if (
        isAfterText &&
        mark?.run.marker === marker &&
        mark.left === run.length
    ) {
        dropMarks(state, state.marks.length - 1);

        return true;
    }

    const isCloser =
        isAfterText ||
        (canClose(marker, before, after) &&
            // What starts a path ends at the first run that can close it.
            (state.unopened.get(run) === true ||
                !canOpen(marker, before, after, run.length)));

    if (!isCloser || !state.unopened.has(run)) return false;
    setUnopened(state, run, undefined);

    return true;
}

/** Whether a mark can start after `before`. */
function isOpeningPlace(before: string): boolean {
    return spaceExpression.test(before) || punctuationExpression.test(before);
}

/** Whether emphasis often touches the letters around it in this script. */
function isJoined(character: string): boolean {
    return (
        unspacedExpression.test(character) || hangulExpression.test(character)
    );
}

/** Notes a run that could not open, or takes the note off. */
function setUnopened(
    state: InlineStateType,
    run: string,
    isMarkedPath: boolean | undefined,
): void {
    const { unopened, changes } = state;
    const previous = unopened.get(run);
    if (isMarkedPath === undefined) unopened.delete(run);
    else unopened.set(run, isMarkedPath);

    changes.push(() => {
        if (previous === undefined) unopened.delete(run);
        else unopened.set(run, previous);
    });
}

/**
 * Whether a run can start emphasis. A `*` between two digits, a single one
 * between two letters, and a single one before `.` or `/` are read as text,
 * as in `2**10`, `a*b` and `*.ts`. Next to Chinese, Japanese, Korean or Thai,
 * a `*` between two letters is emphasis.
 */
function canOpen(
    marker: string,
    before: string,
    after: string,
    length: number,
): boolean {
    if (spaceExpression.test(after)) return false;
    if (punctuationExpression.test(after) && !isOpeningPlace(before)) {
        return false;
    }
    if (marker === "_") return !wordExpression.test(before);
    // A lone mark before a closing bracket, as in `(*)`, is text.
    if (length === 1 && /[)\]}]/.test(after)) return false;
    if (marker !== "*") return true;
    if (/\d/.test(before) && /\d/.test(after)) return false;
    if (length > 1) return true;

    return !(
        after === "." ||
        after === "/" ||
        (wordExpression.test(before) &&
            wordExpression.test(after) &&
            !isJoined(before) &&
            !isJoined(after))
    );
}

/** Adds an open mark. */
function addMark(state: InlineStateType, mark: MarkType): void {
    const name = kindOf(mark.run);
    const kind = state.kinds.get(name) ?? { run: mark.run, count: 0 };
    kind.count += 1;
    state.kinds.set(name, kind);
    state.marks.push(mark);
    state.changes.push(() => {
        state.marks.pop();
        kind.count -= 1;
    });
}

/**
 * Removes each `[` that nothing closes. An image is cut off, and a `[` after
 * a letter or a digit, as in `list[0` and `snake_[0`, stays.
 */
function dropBrackets(block: string, state: InlineStateType): void {
    for (const { start } of state.brackets) {
        if (block.charAt(start) === "!") {
            state.end = start;
            // Code that is open stands in the image.
            state.code = "";
            break;
        }

        // A `_` is part of a word only when a letter or a digit is before it.
        let before = start - 1;
        while (block.charAt(before) === "_") before -= 1;
        if (!/[a-z\d]/i.test(block.charAt(before))) {
            state.removed.add(start);
        }
    }
}

/**
 * Removes a backslash that the text ends with, outside code, when a mark is
 * closed after it, since it would escape that mark.
 */
function dropLoneBackslash(block: string, state: InlineStateType): void {
    if (state.code !== "" || state.marks.length === 0) return;
    const end = block.trimEnd().length;
    let start = end;
    while (block.charAt(start - 1) === "\\") start -= 1;
    if ((end - start) % 2 === 1) state.removed.add(end - 1);
}

/** Cuts off the open marks that have no text after them. */
function dropEmptyMarks(block: string, state: InlineStateType): void {
    let end = state.end;
    const marks = state.marks.filter((mark) => mark.start < end);
    let index = end;
    while (marks.length > 0) {
        while (
            state.removed.has(index - 1) ||
            /\s/.test(block.charAt(index - 1))
        ) {
            index -= 1;
        }

        const mark = marks.at(-1)!;
        if (mark.end < index) break;
        marks.pop();
        index = mark.start;
        end = mark.start;
    }

    state.end = end;
}
