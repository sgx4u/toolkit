import { hasOnlyCrlfLineEnds } from "../utils/line-end.util.js";
import { findMatches } from "../utils/match.util.js";
import type {
    ApplyV4aDiffArgumentsType,
    ApplyV4aDiffResultType,
} from "./apply-v4a-diff.type.js";

/** Lines that follow each other in a section and are replaced by others. */
type ChangeType = { start: number; deleteCount: number; inserted: string[] };

/** One section of a diff: its `@@` lines and the lines under them. */
type SectionType = {
    headerCount: number;
    anchors: string[];
    /** The lines the text must hold: the context and the removed lines. */
    context: string[];
    changes: ChangeType[];
    isAtEnd: boolean;
};

/** One line of a text: its content and its `\n`, `\r\n` or nothing. */
type LineType = { content: string; ending: string };

/** Why a section has no place. */
type FailureType =
    { reason: "not-found" } | { reason: "ambiguous"; matchCount: number };

/** The contents of the lines as they are compared at one strength. */
type ViewType = (strength: number) => readonly string[];

/** Where the `@@` lines of a section leave the search. */
type AnchorType = {
    from: number;
    isChosen: boolean;
    isMissing: boolean;
    /** Next place of an `@@` line that is behind the search, or -1. */
    alternate: number;
};

/**
 * How lines are compared, from the strictest: as written, without white space
 * at the end, without white space at both ends.
 */
const normalizers = [
    (line: string) => line,
    (line: string) => line.trimEnd(),
    (line: string) => line.trim(),
];

/**
 * Applies the V4A diff of one file to `text`: all of it or none. V4A is the
 * format of OpenAI's `apply_patch` tool, whose sections have no line numbers.
 *
 * A section starts with `@@`, or with `@@` followed by a line of the text to
 * search after; several such lines narrow the search in turn. The first section
 * needs no `@@`. Its lines start with a space (kept), `-` (removed) or `+`
 * (added), and an empty line is a kept empty line. Sections are searched one
 * after the other, each after the lines of the one before.
 *
 * Lines are compared as written; when that finds nothing, without the white
 * space at their ends, and then also without their indentation. Added lines are
 * written as the diff has them.
 *
 * Without an `@@` line that is found, the kept and removed lines must fit
 * exactly one place, so a section of added lines only needs an `@@` line or
 * `*** End of File`, unless the text has one place left. After a found `@@`
 * line the first place counts; when that line is behind the search and is there
 * again further on, with a fit before that place and one after it, the section
 * is ambiguous. A single `@@` line that is not in the text is ignored for a
 * section with kept or removed lines; one of several is `"not-found"`. A
 * section that ends with `*** End of File` fits only at the end of the text.
 *
 * Other lines keep their line ends. An added line takes the end of the line it
 * replaces, and otherwise `\r\n` when every line end of `text` is `\r\n`, else
 * `\n`. A text without a last line break stays without one, and a byte order
 * mark stays. On an empty text, a diff of `+` lines only, which is how a new
 * file is written, gives those lines joined by `\n`, so a last line of `+`
 * alone gives the last line break; with `@@` the result ends with a line break.
 *
 * The envelope of several files (`*** Begin Patch`) is not read. An empty diff
 * returns `text`. Nothing throws and no input is mutated.
 *
 * @returns `{ applied: true, text }`, or
 * `{ applied: false, hunkIndex, reason }` with `matchCount` when the reason is
 * `"ambiguous"`. A diff with a section that cannot be read is `"invalid"`
 * whatever the text holds.
 * @example
 * applyV4aDiff({ text: "one\ntwo\n", diff: "@@\n one\n-two\n+2\n" })
 * // { applied: true, text: "one\n2\n" }
 * applyV4aDiff({ text: "x\nx\n", diff: "@@\n-x\n+y\n" })
 * // { applied: false, hunkIndex: 0, reason: "ambiguous", matchCount: 2 }
 * applyV4aDiff({ text: "", diff: "+hello\n+" })
 * // { applied: true, text: "hello\n" }
 * @see {@link applyUnifiedDiff} Applies the hunks of a unified diff.
 * @see {@link applyTextEdits} Replaces quoted passages of a text.
 */
export function applyV4aDiff({
    text,
    diff,
}: ApplyV4aDiffArgumentsType): ApplyV4aDiffResultType {
    const { sections, invalidIndex } = readSections(diff);
    if (invalidIndex !== undefined) {
        return { applied: false, hunkIndex: invalidIndex, reason: "invalid" };
    }

    const mark = text.startsWith("\uFEFF") ? "\uFEFF" : "";
    const body = text.slice(mark.length);
    const lines = splitLines(body);
    const view = createView(lines);
    const result: LineType[] = [];
    let cursor = 0;
    let copied = 0;
    for (const [hunkIndex, section] of sections.entries()) {
        const place = findPlace(view, section, cursor);
        if (typeof place !== "number") {
            return { applied: false, hunkIndex, ...place };
        }

        for (const { start, deleteCount, inserted } of section.changes) {
            const at = place + start;
            while (copied < at) result.push(lines[copied++] as LineType);
            for (const [index, content] of inserted.entries()) {
                const replaced =
                    index < deleteCount ? lines[at + index] : undefined;
                result.push({ content, ending: replaced?.ending ?? "" });
            }

            copied = at + deleteCount;
        }

        cursor = place + section.context.length;
    }

    while (copied < lines.length) result.push(lines[copied++] as LineType);

    const isEnded =
        body === "" ? (sections[0]?.headerCount ?? 0) > 0 : body.endsWith("\n");

    return {
        applied: true,
        text:
            mark +
            joinLines(
                result,
                hasOnlyCrlfLineEnds(body) ? "\r\n" : "\n",
                isEnded,
            ),
    };
}

/** The sections of `diff`, or the index of the first that cannot be read. */
function readSections(diff: string): {
    sections: SectionType[];
    invalidIndex?: number;
} {
    const lines = diff.split(/\r?\n/u);
    if (lines.at(-1) === "") lines.pop();
    const sections: SectionType[] = [];
    let index = 0;
    while (index < lines.length) {
        const anchors: string[] = [];
        let headerCount = 0;
        for (; isHeader(lines[index]); index += 1) {
            const anchor = (lines[index] as string).slice(3);
            if (anchor.trim() !== "") anchors.push(anchor);
            headerCount += 1;
        }

        const context: string[] = [];
        const changes: ChangeType[] = [];
        let change: ChangeType | undefined;
        const first = index;
        for (; index < lines.length; index += 1) {
            const line = lines[index] as string;
            if (isHeader(line) || line === "*** End of File") break;
            const sign = line.charAt(0);
            if (sign === "" || sign === " ") {
                change = undefined;
                context.push(line.slice(1));
                continue;
            }
            if (sign !== "-" && sign !== "+") {
                return { sections, invalidIndex: sections.length };
            }
            if (change === undefined) {
                change = {
                    start: context.length,
                    deleteCount: 0,
                    inserted: [],
                };
                changes.push(change);
            }
            if (sign === "+") {
                change.inserted.push(line.slice(1));
            } else {
                context.push(line.slice(1));
                change.deleteCount += 1;
            }
        }

        // A section has lines, and only the first may go without `@@`.
        if (index === first || (headerCount === 0 && sections.length > 0)) {
            return { sections, invalidIndex: sections.length };
        }

        const isAtEnd = lines[index] === "*** End of File";
        if (isAtEnd) index += 1;
        sections.push({ headerCount, anchors, context, changes, isAtEnd });
    }

    return { sections };
}

/** Whether a line of a diff is an `@@` line. */
function isHeader(line: string | undefined): boolean {
    return line === "@@" || line?.startsWith("@@ ") === true;
}

/** The lines of `text`; a line break at the end adds no empty line. */
function splitLines(text: string): LineType[] {
    const parts = text.split("\n");
    const last = parts.pop() as string;
    const lines = parts.map((part) =>
        part.endsWith("\r")
            ? { content: part.slice(0, -1), ending: "\r\n" }
            : { content: part, ending: "\n" },
    );
    if (last !== "") lines.push({ content: last, ending: "" });

    return lines;
}

/** Makes the compared form of the lines once for each strength that is used. */
function createView(lines: readonly LineType[]): ViewType {
    const views: string[][] = [];

    return (strength) =>
        (views[strength] ??= lines.map(({ content }) =>
            (normalizers[strength] as (line: string) => string)(content),
        ));
}

/** The line where the context of `section` starts, or why it has no place. */
function findPlace(
    view: ViewType,
    section: SectionType,
    cursor: number,
): number | FailureType {
    const { context, isAtEnd } = section;
    const anchor = followAnchors(view, section, cursor);
    if (anchor === undefined) return { reason: "not-found" };
    const { from, isChosen, isMissing, alternate } = anchor;
    const lineCount = view(0).length;
    if (context.length === 0) {
        if (isAtEnd) return lineCount;
        if (isMissing) return { reason: "not-found" };
        const places = lineCount - from + 1;

        return isChosen || places === 1
            ? from
            : { reason: "ambiguous", matchCount: places };
    }

    const end = lineCount - context.length;
    if (end < from) return { reason: "not-found" };
    for (const [strength, normalize] of normalizers.entries()) {
        const lines = view(strength);
        const wanted = context.map(normalize);
        if (isAtEnd) {
            if (findMatches(lines, wanted, end).length > 0) return end;
            continue;
        }

        const matches = findMatches(
            lines,
            wanted,
            from,
            isChosen ? 1 : Number.POSITIVE_INFINITY,
        );
        const [match] = matches;
        if (match === undefined) continue;
        const isContested =
            match <= alternate &&
            findMatches(lines, wanted, alternate + 1, 1).length > 0;
        if (isContested || matches.length > 1) {
            return {
                reason: "ambiguous",
                matchCount: findMatches(lines, wanted, from).length,
            };
        }

        return match;
    }

    return { reason: "not-found" };
}

/**
 * Moves the search past the `@@` lines of a section, as OpenAI's reference
 * does. `undefined` when one of several is not in the text.
 */
function followAnchors(
    view: ViewType,
    { anchors, headerCount }: SectionType,
    cursor: number,
): AnchorType | undefined {
    const anchor = {
        from: cursor,
        isChosen: false,
        isMissing: false,
        alternate: -1,
    };
    for (const [index, name] of anchors.entries()) {
        // The first may be behind the search; a later one narrows it.
        const start = index === 0 ? 0 : anchor.from;
        const strength = [0, 2].find((level) =>
            view(level).includes(normalizers[level]!(name), start),
        );
        if (strength === undefined) {
            if (headerCount > 1) return undefined;
            anchor.isMissing = true;
            continue;
        }

        const lines = view(strength);
        const wanted = normalizers[strength]!(name);
        const match = lines.indexOf(wanted, start);
        anchor.isChosen = true;
        if (match < anchor.from) {
            anchor.alternate = lines.indexOf(wanted, anchor.from);
        } else {
            anchor.from = match + 1;
            anchor.alternate = -1;
        }
    }

    return anchor;
}

/** The text of the lines, with a line end after the last one when `isEnded`. */
function joinLines(
    lines: readonly LineType[],
    lineBreak: string,
    isEnded: boolean,
): string {
    return lines
        .map(({ content, ending }, index) =>
            index < lines.length - 1 || isEnded
                ? content + (ending || lineBreak)
                : content,
        )
        .join("");
}
