import { describe, expect, it } from "vitest";
import { createGlobMatcher } from "../create-glob-matcher/create-glob-matcher.js";
import { isDotListed, writeClassSource } from "../utils/class-source.util.js";
import { parseGlob, stripDotSlash } from "../utils/parse-glob.util.js";
import type { GlobNodeType } from "../utils/parse-glob.util.js";
import { matchesGlob } from "./matches-glob.js";

/**
 * Generated patterns and paths against a second matcher that tries every way
 * to share the path between the pieces. It is slow and simple, and shares only
 * the reading of a pattern with `matchesGlob`. The seed is fixed.
 */

/** Continues a match from an index of the path. */
type RestType = (index: number) => boolean;

const pieces = [
    "a",
    "b",
    ".",
    "/",
    "*",
    "**",
    "**/",
    "/**",
    "?",
    "[.a]",
    "[!a]",
    "[😀]",
    "😀",
    "[[:punct:]]",
    "@(a|.b)",
    "?(a)",
    "*(a)",
    "+(a|b)",
    "+(@(a|b)|)",
    "*(*a)",
    "!(a)",
    "!(*.b)",
    "!(!(a))",
    "@(*a|b)",
    "@(!(a)|b)",
    "{a,.b}",
    "@({a,.b}*)",
    "!(*.{a,b})",
    "+({a,b}|1)",
    "{a,!(b)}",
    "{1..3}",
    "\\/",
    "!",
    "./",
    "(",
];
const characters = ["a", "b", ".", "/", "1", "!", "😀"];

describe("matchesGlob against a second matcher", () => {
    it.each([1, 2, 3, 4])("agrees on many patterns, seed %d", (seed) => {
        const next = createRandom(seed);
        const pick = (list: string[]): string => list[next(list.length)]!;
        let matched = 0;
        for (let count = 0; count < 1_000; count += 1) {
            const pattern = Array.from({ length: 1 + next(6) }, () =>
                pick(pieces),
            ).join("");
            const dot = next(2) === 1;
            const matches = createGlobMatcher({ pattern, dot });
            for (let turn = 0; turn < 20; turn += 1) {
                const path = Array.from({ length: next(8) }, () =>
                    pick(characters),
                ).join("");
                const expected = matchesInReference(path, pattern, dot);
                const name = `${pattern} against ${path}, dot ${dot}`;
                expect(matchesGlob({ path, pattern, dot }), name).toBe(
                    expected,
                );
                expect(matches(path), name).toBe(expected);
                if (expected) matched += 1;
            }
        }
        expect(matched).toBeGreaterThan(1_000);
    });
});

/** The answer of the second matcher. */
function matchesInReference(
    path: string,
    pattern: string,
    dot: boolean,
): boolean {
    const text = stripDotSlash(path);
    const { alternatives, isNegated, matchesEmpty } = parseGlob(pattern);
    if (alternatives === undefined) return false;
    const isEnd: RestType = (index) => index === text.length;
    const isMatch =
        text === ""
            ? matchesEmpty
            : alternatives.some((nodes) =>
                  matchNodes(text, dot, nodes, 0, isEnd, (index) =>
                      isSegmentEnd(text, index),
                  ),
              );

    return isMatch !== isNegated;
}

/**
 * Whether `nodes` and then `rest` match from `index`. `segmentRest` matches
 * what follows `nodes` in the same segment, up to its end, for `!(…)`.
 */
function matchNodes(
    path: string,
    dot: boolean,
    nodes: readonly GlobNodeType[],
    index: number,
    rest: RestType,
    segmentRest: RestType,
): boolean {
    const [node, ...others] = nodes;
    if (node === undefined) return rest(index);
    const after: RestType = (next) =>
        matchNodes(path, dot, others, next, rest, segmentRest);
    const isStart = index === 0 || path[index - 1] === "/";
    const isHidden = !dot && isStart && path[index] === ".";
    const segment = path.slice(index).split("/", 1)[0]!;
    const isDots = isStart && (segment === "." || segment === "..");
    const character = path[index];

    if (node.kind === "literal") {
        return character === node.value && after(index + 1);
    }
    if (node.kind === "slash") return character === "/" && after(index + 1);
    if (node.kind === "notDots") return !isDots && after(index);
    if (node.kind === "globstar" || node.kind === "globstarSlash") {
        if (node.kind === "globstar" && !isHidden && !isDots) {
            if (after(index + segment.length)) return true;
        }
        if (node.kind === "globstarSlash" && after(index)) return true;
        const end = index + segment.length;

        // One more whole folder, then the same node again.
        return (
            !isHidden &&
            !isDots &&
            path[end] === "/" &&
            matchNodes(path, dot, nodes, end + 1, rest, segmentRest)
        );
    }
    if (node.kind === "characterClass") {
        if (character === undefined) return false;
        if (isHidden && !isDotListed(node)) return false;

        return (
            new RegExp(writeClassSource(node)).test(character) &&
            after(index + 1)
        );
    }
    if (node.kind === "question") {
        return segment !== "" && !isHidden && after(index + 1);
    }
    if (node.kind === "star" || node.kind === "starSegment") {
        const fewest = node.kind === "star" ? 0 : 1;

        return !isHidden && someLength(fewest, segment.length, index, after);
    }

    // What follows this group in its segment, which `!(…)` has to read.
    const stop = others.findIndex(
        ({ kind }) => kind === "slash" || kind.startsWith("globstar"),
    );
    const followers = stop < 0 ? others : others.slice(0, stop);
    const toSegmentEnd: RestType = (next) =>
        matchNodes(
            path,
            dot,
            followers,
            next,
            stop < 0 ? segmentRest : (end) => isSegmentEnd(path, end),
            segmentRest,
        );
    const matchOption = (from: number, then: RestType): boolean =>
        node.options.some((option) =>
            matchNodes(path, dot, option, from, then, toSegmentEnd),
        );
    if (node.mark === "!") {
        return (
            !matchOption(index, toSegmentEnd) &&
            !isHidden &&
            someLength(0, segment.length, index, after)
        );
    }
    if (node.mark === "@") return matchOption(index, after);
    if (node.mark === "?") return after(index) || matchOption(index, after);
    const repeat = (from: number): boolean =>
        after(from) || matchOption(from, (next) => next > from && repeat(next));

    return node.mark === "*" ? repeat(index) : matchOption(index, repeat);
}

/** Whether `after` matches when from `fewest` to `most` characters are taken. */
function someLength(
    fewest: number,
    most: number,
    index: number,
    after: RestType,
): boolean {
    for (let length = fewest; length <= most; length += 1) {
        if (after(index + length)) return true;
    }

    return false;
}

/** Whether a segment of the path ends at `index`. */
function isSegmentEnd(path: string, index: number): boolean {
    return index === path.length || path[index] === "/";
}

/** A repeatable source of whole numbers below a limit. */
function createRandom(seed: number): (limit: number) => number {
    let state = seed;

    return (limit) => {
        state = (state * 48_271) % 2_147_483_647;
        return state % limit;
    };
}
