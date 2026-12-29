import type { HtmlNodeType } from "@sgx4u/html";
import {
    addressStartExpression,
    boldMark,
    escapePlainText,
    italicMark,
    readInlinePieces,
    strikeMark,
    writeText,
} from "./read-inline.js";
import type { InlineLinkType, InlinePieceType } from "./read-inline.js";
import type { ExpansionBudgetType } from "../utils/expansion-budget.util.js";
import type { RenderContextType } from "./render-context.js";

/** The marks in the order they are nested when they cover the same text. */
const marks: readonly (readonly [number, string])[] = [
    [strikeMark, "~~"],
    [boldMark, "**"],
    [italicMark, "*"],
];

const wordStartExpression = /^[^\s\p{P}\p{S}]/u;
const wordEndExpression = /[^\s\p{P}\p{S}]$/u;
const punctuationStartExpression = /^[\p{P}\p{S}]/u;
const punctuationEndExpression = /[\p{P}\p{S}]$/u;

/** One character, or one escape, that may move out of a mark. */
const movableStartExpression =
    /^(?:\\[!-/:-@[-`{-~]|\\(?=[\p{L}\p{N}])|!(?!\[)|[^\\`![<*~])/u;

/** The pieces of one block and what is known about them. */
type LineType = {
    pieces: InlinePieceType[];
    /** For each mark, the offset after the run that holds each piece. */
    markEnds: Map<number, number[]>;
    linkStarts: number[];
    linkEnds: number[];
    /** What a line break is written as. */
    lineBreak: string;
    isTildePaired: boolean;
};

/** The run of `*` that opened bold or italic around some pieces. */
type OpenRunType = {
    length: number;
    /** The piece whose mark stands in this run too. */
    shared: number | undefined;
};

/** The pieces to write and what stands around them. */
type RangeType = {
    line: LineType;
    from: number;
    to: number;
    open: number;
    openRun: OpenRunType | undefined;
    isInLink: boolean;
    before: string;
    after: string;
};

/** A mark or a link to write around the pieces up to `end`. */
type WrapperType = { mark: number; delimiter: string; end: number };

/**
 * Writes nodes as paragraphs: one `br` is a hard break and two end the
 * paragraph.
 */
export function renderParagraphs(
    nodes: HtmlNodeType[],
    context: RenderContextType,
): string[] {
    const paragraphs: InlinePieceType[][] = [[]];
    let breaks: InlinePieceType[] = [];
    for (const piece of readInlinePieces(nodes, context)) {
        if (piece.kind === "break") {
            breaks.push(piece);
            continue;
        }
        if (breaks.length > 1) paragraphs.push([]);
        else if (breaks.length === 1) paragraphs.at(-1)!.push(breaks[0]!);

        paragraphs.at(-1)!.push(piece);
        breaks = [];
    }

    limitRepeatedLinks(paragraphs, context.budget);

    return paragraphs
        .map((pieces) => writePieces(pieces, "\\\n"))
        .filter((text) => text !== "")
        .map((text) =>
            text
                .split("\n")
                .map((line) => escapeLineStart(line.trim()))
                .join("\n"),
        );
}

/**
 * A link that spans paragraphs is written in each. Takes it off the pieces of
 * the later ones once its address no longer fits `budget`.
 */
function limitRepeatedLinks(
    paragraphs: readonly InlinePieceType[][],
    budget: ExpansionBudgetType,
): void {
    const written = new Set<InlineLinkType>();
    for (const pieces of paragraphs) {
        const links = new Set(pieces.map((piece) => piece.link));
        for (const link of links) {
            if (link === undefined) continue;
            if (!written.has(link) || budget.take(link.target.length)) {
                written.add(link);
                continue;
            }

            for (const piece of pieces) {
                if (piece.link === link) piece.link = undefined;
            }
        }
    }
}

/** Inline content on one line. */
export function renderLine(
    nodes: HtmlNodeType[],
    context: RenderContextType,
): string {
    return writePieces(readInlinePieces(nodes, context, true), " ").trim();
}

/** Inline content of a table cell, with `<br>` for each line break. */
export function renderCell(
    nodes: HtmlNodeType[],
    context: RenderContextType,
): string {
    return writePieces(readInlinePieces(nodes, context), "<br>")
        .trim()
        .replaceAll("|", "\\|");
}

/** Writes pieces as Markdown. */
function writePieces(pieces: InlinePieceType[], lineBreak: string): string {
    const line: LineType = {
        pieces,
        markEnds: new Map(marks.map(([mark]) => [mark, []])),
        linkStarts: [],
        linkEnds: [],
        lineBreak,
        isTildePaired: false,
    };
    let tildes = 0;
    for (const [index, piece] of pieces.entries()) {
        if (piece.kind === "text" && tildes < 2) {
            tildes += piece.text.split("~", 3).length - 1;
        }

        const isSameLink = pieces[index - 1]?.link === piece.link;
        line.linkStarts[index] = isSameLink
            ? line.linkStarts[index - 1]!
            : index;
    }

    line.isTildePaired = tildes > 1;
    for (let index = pieces.length - 1; index >= 0; index -= 1) {
        const piece = pieces[index]!;
        const next = pieces[index + 1];
        line.linkEnds[index] =
            next?.link === piece.link ? line.linkEnds[index + 1]! : index + 1;
        for (const [mark] of marks) {
            const ends = line.markEnds.get(mark)!;
            ends[index] =
                next !== undefined && (next.marks & mark) !== 0
                    ? ends[index + 1]!
                    : index + 1;
        }
    }

    return writeRange({
        line,
        from: 0,
        to: pieces.length,
        open: 0,
        openRun: undefined,
        isInLink: false,
        before: "",
        after: "",
    });
}

/** Escapes a line that would read as a heading, quote, list, rule or table. */
function escapeLineStart(line: string): string {
    // One test for a `-` and one for the rest, which stays linear.
    const isDivider = line.includes("-") && /^[-:| ]+$/.test(line);

    return isDivider || /^(?:#{1,6}(?: |$)|>|[-+*](?: |$)|=+$)/.test(line)
        ? `\\${line}`
        : line.replace(/^(\d{1,9})([.)])(?= |$)/, "$1\\$2");
}

/**
 * Writes the pieces from `from` to `to`, inside the marks `open`. `openRun` is
 * the run of an open bold or italic. `before` and `after` are what stands around them.
 */
function writeRange({
    line,
    from,
    to,
    open,
    openRun,
    isInLink,
    before,
    after,
}: RangeType): string {
    const parts: string[] = [];
    // The end of what is written, which decides how the next part is read.
    let tail = before;
    let index = from;
    while (index < to) {
        const wrapper = findWrapper(line, index, to, open, isInLink);
        const end = wrapper?.end ?? index + 1;
        const right = end === to ? after : peek(line, end, open, isInLink);
        const piece = line.pieces[index]!;
        const previous = index > from ? line.pieces[index - 1] : undefined;
        // Whether `text` needs an empty comment to stand apart from the tail.
        const needsComment = (text: string): boolean =>
            previous !== undefined &&
            (isGlued(tail, text, {
                reopened: previous.marks & piece.marks & ~open,
                isAfterCode: previous.kind === "code",
            }) ||
                isReference(tail, text) ||
                isUnclosed(tail, text));
        let part: string;
        if (wrapper === undefined) {
            part = writePiece(line, index, isInLink);
        } else if (wrapper.mark === 0) {
            const label = writeRange({
                line,
                from: index,
                to: end,
                open,
                openRun: undefined,
                isInLink: true,
                before: "[",
                after: "]",
            });
            part = `[${label}](${line.pieces[index]!.link!.target})`;
        } else {
            part = writeMarked({
                range: { line, from: index, to: end, open, isInLink },
                wrapper,
                openRun,
                tail,
                right,
                needsComment,
            });
        }

        const last = parts.length - 1;
        // Whether `part` now goes on inside the code span before it.
        let isInCode = false;
        if (last >= 0) {
            const isCodePair =
                previous?.kind === "code" && piece.kind === "code";
            // Two plain code spans that touch are written as one.
            if (
                isCodePair &&
                /(?<!`)`$/.test(tail) &&
                /^`(?![` ])/.test(part)
            ) {
                parts[last] = parts[last]!.slice(0, -1);
                part = part.slice(1);
                isInCode = true;
            } else if (needsComment(part)) {
                part = `<!---->${part}`;
            }
        }
        if (!isInCode && isSplitAddress(tail, part)) part = `<!---->${part}`;
        // `!` in front of a link would make it an image.
        if (!isInCode && part.startsWith("[") && parts[last]?.endsWith("!")) {
            parts[last] = `${parts[last].slice(0, -1)}\\!`;
        }
        // A literal `~` would join the marks of the struck text beside it.
        if (!isInCode && part.startsWith("~~") && endsWithBareTilde(tail)) {
            if (last >= 0) parts[last] = `${parts[last]!.slice(0, -1)}\\~`;
        } else if (!isInCode && /^~(?!~)/.test(part) && tail.endsWith("~~")) {
            part = `\\${part}`;
        }

        parts.push(part);
        // Long enough for the longest character reference.
        tail = `${tail}${part}`.slice(-40);
        index = end;
    }

    return parts.join("");
}

/** The link or mark that starts at `index` and reaches furthest. */
function findWrapper(
    line: LineType,
    index: number,
    to: number,
    open: number,
    isInLink: boolean,
): WrapperType | undefined {
    const piece = line.pieces[index]!;
    let found: WrapperType | undefined =
        piece.link === undefined || isInLink
            ? undefined
            : {
                  mark: 0,
                  delimiter: "[",
                  end: Math.min(line.linkEnds[index]!, to),
              };
    for (const [mark, delimiter] of marks) {
        if ((piece.marks & ~open & mark) === 0) continue;
        let end = Math.min(line.markEnds.get(mark)![index]!, to);
        // A mark cannot end inside a link that it does not start in.
        const next = line.pieces[end];
        if (
            !isInLink &&
            next?.link !== undefined &&
            next.link !== piece.link &&
            line.pieces[end - 1]!.link === next.link
        ) {
            end = line.linkStarts[end]!;
            while (end > index && isGap(line.pieces[end - 1])) end -= 1;
            if (end === index) continue;
        }
        if (found === undefined || end > found.end) {
            found = { mark, delimiter, end };
        }
    }

    return found;
}

/** How the Markdown at `index` starts, as far as a mark before it cares. */
function peek(
    line: LineType,
    index: number,
    open: number,
    isInLink: boolean,
): string {
    const piece = line.pieces[index]!;
    if (piece.link !== undefined && !isInLink) return "[";
    let start = "";
    for (const [mark, delimiter] of marks) {
        if ((piece.marks & ~open & mark) !== 0) start += delimiter;
    }

    return `${start}${writePiece(line, index, isInLink).slice(0, 2)}`;
}

/**
 * Whether two code spans, or a mark in `reopened` that closes and opens again,
 * would be read as one run at the seam of `tail` and `part`. An empty comment,
 * which shows nothing, keeps them apart.
 */
function isGlued(
    tail: string,
    part: string,
    { reopened, isAfterCode }: { reopened: number; isAfterCode: boolean },
): boolean {
    const first = part.charAt(0);
    if (!tail.endsWith(first)) return false;
    // In code, a `\` before the closing backtick is text.
    if (first === "`") return isAfterCode || !isEscaped(tail, tail.length - 1);

    return (
        reopened !== 0 &&
        /[*~]/.test(first) &&
        !isEscaped(tail, tail.length - 1)
    );
}

/**
 * Whether `tail` and `part` would together spell a character reference, such
 * as `&copy;`, which neither of them holds alone.
 */
function isReference(tail: string, part: string): boolean {
    const end = /^#?[a-z\d]{0,32};/i.exec(part)?.[0];
    if (end === undefined) return false;
    const start = /(?<!\\)&#?[a-z\d]{0,32}$/i.exec(tail)?.[0];

    return start !== undefined && /^&#?[a-z\d]+;$/i.test(`${start}${end}`);
}

/**
 * Whether the mark that ends `tail` has punctuation in front of it, such as
 * another mark, and `part` would stop it from closing, which happens when the
 * mark expected after it is left out.
 */
function isUnclosed(tail: string, part: string): boolean {
    const isBeforeWord = /^[^\s\p{P}\p{S}]/u.test(part);
    if (tail.endsWith("~~")) {
        return isBeforeWord && /[\p{P}\p{S}]~~$/u.test(tail);
    }

    return (
        (isBeforeWord || part.startsWith("*")) &&
        /(?:\\[*~]|(?![\\*~])[\p{P}\p{S}])\*+$/u.test(tail)
    );
}

/** Writes one piece without its marks and link. */
function writePiece(line: LineType, index: number, isInLink: boolean): string {
    const { kind, text } = line.pieces[index]!;
    if (kind === "break") return line.lineBreak;
    if (kind === "image") return text;
    if (kind === "code" && !(isInLink && isDefinition(line, index))) {
        return writeCode(text);
    }
    if (kind === "space") return " ";
    // What stands around the text decides what has to be escaped.
    const piece = line.pieces[index]!;
    const before = isSpaceBeside(piece, line.pieces[index - 1]) ? " " : "";
    const after = isSpaceBeside(piece, line.pieces[index + 1]) ? " " : "";
    const next = line.pieces[index + 1];
    const isFollowed = next !== undefined && next.kind !== "space";
    const spaced = `${before}${text}${after}`;
    const escaped = isInLink
        ? escapePlainText(spaced, line.isTildePaired, isFollowed)
        : writeText(spaced, line.isTildePaired, isFollowed);

    return escaped.slice(before.length, escaped.length - after.length);
}

/**
 * Writes the pieces of `range` with the mark of `wrapper` around them, between
 * `tail` and `right`, or without it where the mark could not open or close, or
 * where its `*` would close the open bold or italic instead.
 */
function writeMarked({
    range,
    wrapper: { mark, delimiter },
    openRun,
    tail,
    right,
    needsComment,
}: {
    range: Pick<RangeType, "line" | "from" | "to" | "open" | "isInLink">;
    wrapper: WrapperType;
    openRun: OpenRunType | undefined;
    tail: string;
    right: string;
    needsComment: (part: string) => boolean;
}): string {
    const { line, from, to } = range;
    const open = range.open | mark;
    const size = delimiter.length;
    const wrapInside = (run: OpenRunType | undefined): string | undefined => {
        const inside = writeRange({
            ...range,
            open,
            openRun: run,
            before: `${tail}${delimiter}`,
            after: `${delimiter}${right}`,
        });
        // A `\` at the end of code does not escape the closing backtick.
        const isCodeEnd =
            line.pieces[to - 1]!.kind === "code" && inside.endsWith("`");

        return wrap(inside, delimiter, tail, right, isCodeEnd);
    };

    const isOuter = openRun === undefined && mark !== strikeMark;
    let wrapped = wrapInside(
        isOuter ? { length: size, shared: undefined } : openRun,
    );
    if (wrapped !== undefined && mark !== strikeMark) {
        const run = readOpeningRun(
            needsComment(wrapped) ? "<!---->" : tail,
            wrapped,
        );
        if (openRun !== undefined) {
            const isMisread =
                run.canClose &&
                from !== openRun.shared &&
                (openRun.length + size) % 3 !== 0;
            if (isMisread) wrapped = undefined;
        } else if (run.length !== size) {
            // Other marks joined the run, which decides what can close it.
            const other = ~open & ~strikeMark;
            let inner = from;
            while (inner < to && (line.pieces[inner]!.marks & other) === 0) {
                inner += 1;
            }

            wrapped = wrapInside({
                length: run.length,
                shared: run.written > size ? inner : undefined,
            });
        }
    }

    // Without the mark, the inside stands next to other text.
    return (
        wrapped ??
        writeRange({ ...range, open, openRun, before: tail, after: right })
    );
}

/**
 * Puts a mark around text, between what comes before and after it. Spaces at
 * the ends stay outside. So does punctuation that would stop the mark from
 * opening or closing next to a letter, as in `**Note:**text`; where Markdown
 * syntax stands there, the result is `undefined` and the mark is left out.
 */
function wrap(
    text: string,
    mark: string,
    before: string,
    after: string,
    isCodeEnd: boolean,
): string | undefined {
    let inside = text.trim();
    if (inside === "") return text;
    let start = text.slice(0, text.length - text.trimStart().length);
    let end = text.slice(text.trimEnd().length);
    if (mark === "~~") inside = escapeEdgeTildes(inside);

    // Marks of the same character beside these make one run with them, so
    // what matters is the character on the far side of the run.
    const previous = before.slice(0, findRunStart(before, mark[0]!));
    const following = after.replace(mark === "~~" ? /^~+/ : /^\*+/, "");
    if (start === "" && wordEndExpression.test(previous)) {
        const marked = /^(?:\*|~~)*/.exec(inside)![0];
        const rest = inside.slice(marked.length);
        // Another mark between the letter and the text is punctuation too.
        if (hasOtherMark(marked, mark)) return undefined;
        if (punctuationStartExpression.test(rest)) {
            const moved = movableStartExpression.exec(rest)?.[0];
            if (marked !== "" || moved === undefined) return undefined;
            // A literal backslash would escape the mark.
            start = moved === "\\" ? "\\\\" : moved;
            inside = inside.slice(moved.length);
        }
    }
    if (end === "" && wordStartExpression.test(following)) {
        const isEndEscaped = !isCodeEnd && isEscaped(inside, inside.length - 1);
        const marked = isEndEscaped ? "" : readEndMarks(inside);
        const rest = inside.slice(0, inside.length - marked.length);
        if (hasOtherMark(marked, mark)) return undefined;
        if (punctuationEndExpression.test(rest)) {
            const moved = isEndEscaped
                ? inside.slice(-2)
                : /[^)`>\]*~]$/u.exec(rest)?.[0];
            if (marked !== "" || moved === undefined) return undefined;
            end = moved;
            inside = inside.slice(0, -moved.length);
        }
    }

    // A hard break left at an edge would escape the mark or stop it.
    while (inside.startsWith("\\\n")) {
        start += "\\\n";
        inside = inside.slice(2);
    }
    while (inside.endsWith("\\\n")) {
        end = `\\\n${end}`;
        inside = inside.slice(0, -2);
    }

    const core = inside.trim();
    if (core === "") return `${start}${inside}${end}`;
    start += inside.slice(0, inside.length - inside.trimStart().length);
    end = inside.slice(inside.trimEnd().length) + end;

    // What moved out above can leave a literal mark at an edge.
    const edged =
        mark === "~~" ? escapeEdgeTildes(core) : escapeEdgeAsterisks(core);

    return `${start}${mark}${edged}${mark}${end}`;
}

/**
 * The run of `*` that opens `part`: its length with the marks of `tail` that
 * it joins, how much of it is in `part`, and whether it
 * could also close a mark: then CommonMark pairs it with an open run, unless
 * their lengths add up to a multiple of three.
 */
function readOpeningRun(
    tail: string,
    part: string,
): { length: number; written: number; canClose: boolean } {
    const outside = /^(?:\\[^]|[^*\\])*/.exec(part)![0];
    const head = `${tail}${outside}`;
    const before = head.slice(0, findRunStart(head, "*"));
    const opened = part.slice(outside.length);
    const after = opened.replace(/^\*+/, "");
    const canClose =
        wordEndExpression.test(before) ||
        (punctuationEndExpression.test(before) &&
            !wordStartExpression.test(after));

    const written = opened.length - after.length;

    return {
        length: head.length - before.length + written,
        written,
        canClose,
    };
}

/**
 * Whether an address starts across the seam of `tail` and `part`, as when a
 * `.` moves out of a mark to stand after `www`. Each was escaped without the
 * other, so GitHub could link them up to a `\` that follows and free what it
 * escapes.
 */
function isSplitAddress(tail: string, part: string): boolean {
    // Most seams are beside a space, which this ends before the search below.
    if (/[\s<>]$/.test(tail) || /^[\s<>]/.test(part)) return false;
    const head = /[^\s<>]*$/.exec(tail)![0];
    const joined = `${head}${/^[^\s<>]*/.exec(part)![0]}`;

    return [...joined.matchAll(addressStartExpression)].some(
        ({ 0: start, index }) => {
            // The start ends with its `.` or `://`.
            const length = start.length + (/^www$/i.test(start) ? 1 : 3);

            return index < head.length && index + length > head.length;
        },
    );
}

/**
 * Whether the code at `index` holds `]:`, alone or with the code it is joined
 * to, which can turn the line of a link into a link definition.
 */
function isDefinition({ pieces }: LineType, index: number): boolean {
    const { text, link } = pieces[index]!;
    const next = pieces[index + 1];
    const isJoined =
        next?.kind === "code" && next.link === link && next.text[0] === ":";

    return text.includes("]:") || (text.endsWith("]") && isJoined);
}

/** Whether a piece is a space or a line break. */
function isGap(piece: InlinePieceType | undefined): boolean {
    return piece?.kind === "space" || piece?.kind === "break";
}

/** Writes a code span whose fence is not in the code. */
function writeCode(code: string): string {
    const runs = new Set(code.match(/`+/g) ?? []);
    let fence = "`";
    while (runs.has(fence)) fence += "`";
    const gap = code.startsWith("`") || code.endsWith("`") ? " " : "";

    return `${fence}${gap}${code}${gap}${fence}`;
}

/** Whether a space, with no mark between, stands beside a piece. */
function isSpaceBeside(
    piece: InlinePieceType,
    other: InlinePieceType | undefined,
): boolean {
    return other?.kind === "space" && other.marks === piece.marks;
}

/** Escapes a `~` at either edge of struck text, as `~~~` strikes nothing. */
function escapeEdgeTildes(text: string): string {
    const escaped = text.replace(/^~/, "\\~");

    return endsWithBareTilde(escaped) ? `${escaped.slice(0, -1)}\\~` : escaped;
}

/**
 * Where the run of `character` that ends `text` starts, without one that a
 * backslash escapes. A loop, since a regular expression is quadratic here.
 */
function findRunStart(text: string, character: string): number {
    let start = text.length;
    while (start > 0 && text.charAt(start - 1) === character) start -= 1;
    const isFirstEscaped = character !== "\\" && isEscaped(text, start);

    return isFirstEscaped && start < text.length ? start + 1 : start;
}

/** Whether `marked` holds a mark of another character than `mark`. */
function hasOtherMark(marked: string, mark: string): boolean {
    return marked.replaceAll(mark.charAt(0), "") !== "";
}

/** The `*` and `~~` marks that end `text`. */
function readEndMarks(text: string): string {
    let start = text.length;
    for (;;) {
        if (text.charAt(start - 1) === "*") start -= 1;
        else if (text.slice(start - 2, start) === "~~") start -= 2;
        else return text.slice(start);
    }
}

/**
 * Escapes a literal `*` run at either edge of emphasis, which would join its
 * marks. Only a literal one has a space, or nothing, on its inner side.
 */
function escapeEdgeAsterisks(text: string): string {
    const escape = (run: string): string => "\\*".repeat(run.length);

    return text
        .replace(/^\*+(?=\s|$)/, escape)
        .replace(/(?<=^|\s)\*+$/, escape);
}

/** Whether `text` ends with a `~` that no backslash escapes. */
function endsWithBareTilde(text: string): boolean {
    return text.endsWith("~") && !isEscaped(text, text.length - 1);
}

/** Whether an odd number of backslashes stands before `index`. */
function isEscaped(text: string, index: number): boolean {
    const start = findRunStart(text.slice(0, index), "\\");

    return (index - start) % 2 === 1;
}
