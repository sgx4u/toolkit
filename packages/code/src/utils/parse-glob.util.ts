import { expandBraces, maximumGroupNesting } from "./expand-braces.util.js";
import {
    posixClassPattern,
    readClassEnds,
    readGroupEnd,
    readGroupEnds,
    splitOptions,
} from "./read-class-ends.util.js";

/** Most `!(…)` groups one pattern may hold. */
const maximumNegatedGroups = 32;

/** The members of each POSIX class, as ASCII ranges. */
const posixRanges: Record<string, string> = {
    alnum: "09AZaz",
    alpha: "AZaz",
    ascii: "\u0000\u007F",
    blank: "\t\t  ",
    cntrl: "\u0000\u001F\u007F\u007F",
    digit: "09",
    graph: "!~",
    lower: "az",
    print: " ~",
    punct: "!/:@[`{~",
    space: "\t\r  ",
    upper: "AZ",
    word: "09AZaz__",
    xdigit: "09AFaf",
};

/** Options that change how a glob is read. */
export type GlobOptionsType = {
    dot: boolean;
    ignoreCase: boolean;
};

/** An inclusive range of characters in a class. */
type CharacterRangeType = readonly [string, string];

/** The mark in front of the `(` of an extended group. */
type GroupMarkType = "@" | "?" | "*" | "+" | "!";

/** One piece of a glob. */
export type GlobNodeType =
    | { kind: "literal"; value: string }
    | { kind: "slash" }
    | { kind: "question" }
    | { kind: "star" }
    | { kind: "starSegment" }
    | { kind: "globstar" }
    | { kind: "globstarSlash" }
    /** In front of a segment with a wildcard, which skips `.` and `..`. */
    | { kind: "notDots" }
    | {
          kind: "characterClass";
          negated: boolean;
          ranges: CharacterRangeType[];
      }
    | { kind: "group"; mark: GroupMarkType; options: GlobNodeType[][] };

/** A glob that has been read. */
type ParsedGlobType = {
    /** Whether a leading `!` turns the pattern into an exclusion. */
    isNegated: boolean;
    /** Whether the empty path matches. */
    matchesEmpty: boolean;
    /**
     * One sequence for each brace alternative, or `undefined` when the
     * pattern passes a limit.
     */
    alternatives: GlobNodeType[][] | undefined;
};

/** What the parser of one alternative carries along. */
type ParseStateType = {
    pattern: string;
    classEnds: Int32Array;
    groupEnds: Int32Array;
    negatedGroups: number;
    isOverLimit: boolean;
};

/**
 * Reads a glob: the leading `!`, the braces, a leading `./`, then each
 * alternative.
 */
export function parseGlob(glob: string): ParsedGlobType {
    const start = countExclusionMarks(glob);
    const isNegated = start % 2 === 1;
    const expanded = expandBraces(glob.slice(start));
    if (expanded === undefined) {
        return { isNegated, matchesEmpty: false, alternatives: undefined };
    }

    const alternatives: GlobNodeType[][] = [];
    let matchesEmpty = false;
    for (const text of expanded) {
        const alternative = parseAlternative(stripDotSlash(text));
        if (alternative === undefined) {
            return { isNegated, matchesEmpty: false, alternatives: undefined };
        }

        alternatives.push(alternative);
        matchesEmpty ||=
            alternative.length > 0 && alternative.every(isGlobstar);
    }

    // An empty brace option matches nothing, an empty pattern the empty path.
    matchesEmpty ||= expanded.length === 1 && alternatives[0]?.length === 0;

    return { isNegated, matchesEmpty, alternatives };
}

/** Counts the leading `!` marks that exclude. `!(` opens an extended group. */
function countExclusionMarks(glob: string): number {
    let count = 0;
    while (glob.charAt(count) === "!" && glob.charAt(count + 1) !== "(") {
        count += 1;
    }

    return count;
}

/** Removes the `./` steps in front of a path or a pattern. */
export function stripDotSlash(text: string): string {
    let start = 0;
    while (text.startsWith("./", start)) start += 2;

    return text.slice(start);
}

/** Parses one brace alternative. */
function parseAlternative(pattern: string): GlobNodeType[] | undefined {
    const classEnds = readClassEnds(pattern);
    const state: ParseStateType = {
        pattern,
        classEnds,
        groupEnds: readGroupEnds(pattern, classEnds),
        negatedGroups: 0,
        isOverLimit: false,
    };
    const nodes = parseSequence(state, 0, pattern.length, 0, false);

    return state.isOverLimit ? undefined : guardWildcardSegments(nodes);
}

/** Parses the pieces from `start` up to `end`. */
function parseSequence(
    state: ParseStateType,
    start: number,
    end: number,
    depth: number,
    isRepeated: boolean,
): GlobNodeType[] {
    const nodes: GlobNodeType[] = [];
    let index = start;
    while (index < end && !state.isOverLimit) {
        const groupEnd = readGroupEnd(state.pattern, state.groupEnds, index);
        if (groupEnd >= 0) {
            const mark = state.pattern.charAt(index) as GroupMarkType;
            nodes.push(
                parseGroup(state, mark, index + 2, groupEnd, depth, isRepeated),
            );
            index = groupEnd + 1;
            continue;
        }

        index = parsePiece(state, index, nodes);
    }

    return nodes;
}

/** Puts `notDots` in front of each segment that holds a wildcard. */
function guardWildcardSegments(nodes: GlobNodeType[]): GlobNodeType[] {
    const guarded: GlobNodeType[] = [];
    let segment: GlobNodeType[] = [];
    const finish = (): void => {
        if (segment.some((node) => node.kind !== "literal")) {
            guarded.push({ kind: "notDots" });
        }

        for (const node of segment) guarded.push(node);
        segment = [];
    };
    for (const node of nodes) {
        if (node.kind === "slash" || isGlobstar(node)) {
            finish();
            guarded.push(node);
        } else {
            segment.push(node);
        }
    }

    finish();

    return guarded;
}

/** Parses the `|` options of one extended group. */
function parseGroup(
    state: ParseStateType,
    mark: GroupMarkType,
    start: number,
    end: number,
    depth: number,
    isRepeated: boolean,
): GlobNodeType {
    if (mark === "!") state.negatedGroups += 1;
    // A `!(…)` inside a repeated group has no linear matching.
    if (
        depth >= maximumGroupNesting ||
        state.negatedGroups > maximumNegatedGroups ||
        (mark === "!" && isRepeated)
    ) {
        state.isOverLimit = true;

        return { kind: "group", mark, options: [] };
    }

    const isInsideRepeat = isRepeated || mark === "*" || mark === "+";
    const { pattern, classEnds, groupEnds } = state;
    const options = splitOptions(
        pattern,
        { classEnds, groupEnds },
        { start, end, isBraceAware: false },
    ).map(([from, to]) =>
        parseSequence(state, from, to, depth + 1, isInsideRepeat),
    );

    return { kind: "group", mark, options };
}

/** Parses one piece at `index`, adds it to `nodes` and gives the next index. */
function parsePiece(
    state: ParseStateType,
    index: number,
    nodes: GlobNodeType[],
): number {
    const { pattern } = state;
    const character = pattern.charAt(index);
    if (character === "\\" && index + 1 < pattern.length) {
        const value = pattern.charAt(index + 1);
        nodes.push(
            value === "/" ? { kind: "slash" } : { kind: "literal", value },
        );

        return index + 2;
    }
    if (character === "*") return parseStar(state, index, nodes);
    const end = state.classEnds[index] as number;
    if (end >= 0) {
        nodes.push(parseCharacterClass(pattern, index, end));

        return end;
    }
    if (character === "/") nodes.push({ kind: "slash" });
    else if (character === "?") nodes.push({ kind: "question" });
    else nodes.push({ kind: "literal", value: character });

    return index + 1;
}

/**
 * Parses a run of stars: `*`, a whole-segment `*`, a whole-segment `**`,
 * or three or more stars as one `*`.
 */
function parseStar(
    state: ParseStateType,
    index: number,
    nodes: GlobNodeType[],
): number {
    const { pattern } = state;
    let end = index + 1;
    while (
        pattern.charAt(end) === "*" &&
        readGroupEnd(pattern, state.groupEnds, end) < 0
    ) {
        end += 1;
    }

    const isWholeSegment =
        (index === 0 || pattern.charAt(index - 1) === "/") &&
        (end >= pattern.length || pattern.charAt(end) === "/");
    if (!isWholeSegment) nodes.push({ kind: "star" });
    else if (end - index !== 2) nodes.push({ kind: "starSegment" });
    else if (pattern.charAt(end) === "/") {
        nodes.push({ kind: "globstarSlash" });

        return end + 1;
    } else nodes.push({ kind: "globstar" });

    return end;
}

/** Parses the class from the `[` at `start` to just before `end`. */
function parseCharacterClass(
    pattern: string,
    start: number,
    end: number,
): GlobNodeType {
    let index = start + 1;
    const negated =
        pattern.charAt(index) === "!" || pattern.charAt(index) === "^";
    if (negated) index += 1;

    const ranges: CharacterRangeType[] = [];
    if (pattern.charAt(index) === "]") {
        ranges.push(["]", "]"]);
        index += 1;
    }

    const closer = end - 1;
    while (index < closer) {
        posixClassPattern.lastIndex = index;
        const posix = posixClassPattern.exec(pattern);
        if (posix !== null) {
            addPosixRanges(ranges, posix[1] as string);
            index += posix[0].length;
            continue;
        }

        const first = readClassCharacter(pattern, index);
        index = first.next;
        if (pattern.charAt(index) === "-" && index + 1 < closer) {
            const last = readClassCharacter(pattern, index + 1);
            // A range written backwards holds nothing.
            if (first.value <= last.value) {
                ranges.push([first.value, last.value]);
            }

            index = last.next;
        } else {
            ranges.push([first.value, first.value]);
        }
    }

    return { kind: "characterClass", negated, ranges };
}

/** Adds the ASCII ranges of a POSIX class name. */
function addPosixRanges(ranges: CharacterRangeType[], name: string): void {
    const pairs = posixRanges[name] as string;
    for (let index = 0; index < pairs.length; index += 2) {
        ranges.push([pairs.charAt(index), pairs.charAt(index + 1)]);
    }
}

/** One class character, honouring a backslash. */
function readClassCharacter(
    pattern: string,
    index: number,
): { value: string; next: number } {
    if (pattern.charAt(index) === "\\" && index + 1 < pattern.length) {
        return { value: pattern.charAt(index + 1), next: index + 2 };
    }

    return { value: pattern.charAt(index), next: index + 1 };
}

/** Whether a `!(…)` group is among `nodes`, at any depth. */
export function holdsNegation(nodes: GlobNodeType[]): boolean {
    return nodes.some(
        (node) =>
            node.kind === "group" &&
            (node.mark === "!" || node.options.some(holdsNegation)),
    );
}

/** Whether `node` is a `**` segment. */
function isGlobstar(node: GlobNodeType): boolean {
    return node.kind === "globstar" || node.kind === "globstarSlash";
}
