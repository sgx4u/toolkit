import type { DiffTextPartType } from "../diff-text/diff-text.type.js";
import type {
    DiffRowSideType,
    DiffRowType,
} from "../get-diff-rows/get-diff-rows.type.js";
import { diffTokens } from "./diff.util.js";
import { splitSegments } from "./segment.util.js";

/**
 * The most removed and added line pairs of one block that are compared to
 * find similar lines, such as 100 lines against 100.
 */
const maximumPairCount = 10_000;

/** The least share of words two lines have in common to count as similar. */
const minimumSimilarity = 0.5;

/** The words of one line, each with how often it occurs. */
type LineWordsType = {
    counts: Map<string, number>;
    total: number;
};

/**
 * Adds the rows of one block of removed and added lines to `rows`. The
 * indexes are those of the first line of each side, counted from `0`.
 *
 * @example
 * addReplacedRows(rows, { first: ["a"], second: [], firstIndex: 0, secondIndex: 0, segmenter })
 * // adds { type: "delete", first: { lineNumber: 1, parts: [{ type: "delete", text: "a" }] } }
 */
export function addReplacedRows(
    rows: DiffRowType[],
    {
        first,
        second,
        firstIndex,
        secondIndex,
        segmenter,
    }: {
        first: readonly string[];
        second: readonly string[];
        firstIndex: number;
        secondIndex: number;
        segmenter: Intl.Segmenter;
    },
): void {
    let firstDone = 0;
    let secondDone = 0;
    // The lines of a similar pair are the first ones after its end, so the next
    // round puts them in one row.
    const ends: [number, number][] = [
        ...findSimilarPairs(first, second, segmenter),
        [first.length, second.length],
    ];
    for (const [firstEnd, secondEnd] of ends) {
        while (firstDone < firstEnd && secondDone < secondEnd) {
            rows.push(
                toChangeRow(
                    [firstIndex + firstDone, first[firstDone] as string],
                    [secondIndex + secondDone, second[secondDone] as string],
                    segmenter,
                ),
            );
            firstDone += 1;
            secondDone += 1;
        }

        for (; firstDone < firstEnd; firstDone += 1) {
            const text = first[firstDone] as string;
            rows.push({
                type: "delete",
                first: toSide(firstIndex + firstDone, "delete", text),
            });
        }
        for (; secondDone < secondEnd; secondDone += 1) {
            const text = second[secondDone] as string;
            rows.push({
                type: "insert",
                second: toSide(secondIndex + secondDone, "insert", text),
            });
        }
    }
}

/**
 * A side whose whole line is one part. `index` counts from `0`.
 *
 * @example
 * toSide(0, "equal", "a") // { lineNumber: 1, parts: [{ type: "equal", text: "a" }] }
 */
export function toSide(
    index: number,
    type: DiffTextPartType["type"],
    text: string,
): DiffRowSideType {
    return {
        lineNumber: index + 1,
        parts: text === "" ? [] : [{ type, text }],
    };
}

/**
 * The pairs of similar lines with the highest total similarity that keep the
 * order of both sides, as `[firstIndex, secondIndex]`.
 */
function findSimilarPairs(
    first: readonly string[],
    second: readonly string[],
    segmenter: Intl.Segmenter,
): [number, number][] {
    const pairCount = first.length * second.length;
    if (pairCount === 0 || pairCount > maximumPairCount) return [];

    const firstWords = first.map((line) => countWords(line, segmenter));
    const secondWords = second.map((line) => countWords(line, segmenter));
    const width = second.length + 1;
    const scores = new Float64Array((first.length + 1) * width);
    const isPaired = new Uint8Array(scores.length);
    for (let row = first.length - 1; row >= 0; row -= 1) {
        for (let column = second.length - 1; column >= 0; column -= 1) {
            const cell = row * width + column;
            let best = Math.max(
                scores[cell + width] as number,
                scores[cell + 1] as number,
            );
            const similarity = getSimilarity(
                firstWords[row] as LineWordsType,
                secondWords[column] as LineWordsType,
            );
            const paired = (scores[cell + width + 1] as number) + similarity;
            if (similarity >= minimumSimilarity && paired > best) {
                best = paired;
                isPaired[cell] = 1;
            }

            scores[cell] = best;
        }
    }

    const pairs: [number, number][] = [];
    let row = 0;
    let column = 0;
    while (row < first.length && column < second.length) {
        const cell = row * width + column;
        if (isPaired[cell] === 1) {
            pairs.push([row, column]);
            row += 1;
            column += 1;
        } else if (scores[cell] === scores[cell + width]) row += 1;
        else column += 1;
    }

    return pairs;
}

/** A row of one line that replaced another, with the changed words marked. */
function toChangeRow(
    [firstIndex, firstText]: [number, string],
    [secondIndex, secondText]: [number, string],
    segmenter: Intl.Segmenter,
): DiffRowType {
    const parts = diffTokens(
        splitSegments(firstText, segmenter),
        splitSegments(secondText, segmenter),
    );

    return {
        type: "change",
        first: {
            lineNumber: firstIndex + 1,
            parts: parts.filter((part) => part.type !== "insert"),
        },
        second: {
            lineNumber: secondIndex + 1,
            parts: parts
                .filter((part) => part.type !== "delete")
                .map((part) => ({ ...part })),
        },
    };
}

/** Counts the words and marks of a line, without its spaces. */
function countWords(line: string, segmenter: Intl.Segmenter): LineWordsType {
    const counts = new Map<string, number>();
    let total = 0;
    for (const { segment } of segmenter.segment(line)) {
        if (segment.trim() === "") continue;
        counts.set(segment, (counts.get(segment) ?? 0) + 1);
        total += 1;
    }

    return { counts, total };
}

/** The share of words two lines have in common, from `0` to `1`. */
function getSimilarity(first: LineWordsType, second: LineWordsType): number {
    if (first.total === 0 || second.total === 0) return 0;
    let shared = 0;
    for (const [word, count] of first.counts) {
        shared += Math.min(count, second.counts.get(word) ?? 0);
    }

    return (2 * shared) / (first.total + second.total);
}
