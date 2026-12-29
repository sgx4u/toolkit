import { listCharacters } from "../utils/atoms.util.js";
import { readChunkOptions } from "../utils/chunk-options.util.js";
import {
    isUnchanged,
    listDiffLines,
    writeLines,
} from "../utils/diff-lines.util.js";
import type { DiffLineType } from "../utils/diff-lines.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import type {
    ChunkDiffArgumentsType,
    DiffChunkType,
} from "./chunk-diff.type.js";

/**
 * Splits a unified diff into chunks of at most `maxTokens` tokens, each a diff
 * that can be read alone.
 *
 * Use it to have a model review a change that is larger than its context. The
 * call takes the diff itself, which uses every default, or one arguments
 * object. Small files share a chunk. A file is cut only when it does not fit
 * alone, first between hunks and then between lines, beside an unchanged line
 * where it can. Every chunk repeats the header of its files, and the `@@` line
 * of a hunk that was cut has the line numbers and counts of its part, so a
 * comment on a line lands on the right one.
 *
 * It reads the output of `git diff`, `git show`, `git log -p` and `diff -u`,
 * the `@@@` hunks of a merge, and hunks with no file header, such as the
 * `patch` of a file in GitHub's API. Text between the files, such as a commit
 * message, is kept as it is. A line that does not fit alone is written as
 * several lines with its sign. A chunk ends with the line end of its last line.
 * The parts from `start` to `end` follow each other and cover the whole diff. A
 * diff of only whitespace gives `[]`.
 *
 * @returns The chunks, in the order of the diff.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When the header of a file with one character of a line counts more than `maxTokens`. A `\ No newline at end of file` line counts with the line above it.
 * @example
 * chunkDiff({
 *     diff: "--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,2 @@\n-one\n+two\n three\n",
 *     maxTokens: 14,
 *     countTokens: (text) => text.trim().split(/\s+/).length,
 * })
 * // [{ text: "--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,2 @@\n-one\n+two\n three\n", paths: ["x.ts"], start: 0, end: 55, tokenCount: 11 }]
 * @see {@link truncateDiffToTokens} Shortens a diff to one prompt instead.
 * @see {@link chunkCode} Splits source code.
 */
export function chunkDiff(
    input: string | ChunkDiffArgumentsType,
): DiffChunkType[] {
    const { diff, ...options } =
        typeof input === "string" ? { diff: input } : input;
    const { maxTokens, countTokens, locale } = readChunkOptions("chunkDiff", {
        ...options,
        overlapTokens: 0,
    });
    if (diff.trim() === "") return [];

    const fits = (part: readonly DiffLineType[]): boolean =>
        countTokens(writeLines(part)) <= maxTokens;
    const waiting = listDiffLines(diff);
    const chunks: DiffChunkType[] = [];

    let first = 0;
    while (first < waiting.length) {
        let end = findLastFit(first, waiting.length, (candidate) =>
            fits(waiting.slice(first, candidate)),
        );
        if (end === first) {
            const parts = splitLine(waiting[first]!, fits, locale);
            if (parts === undefined) {
                throw new RangeError(
                    `chunkDiff: maxTokens must be at least the token count of the header of a file with one character of a line, received ${maxTokens}`,
                );
            }

            // Every part but the last fills a chunk; the last one can share.
            for (const part of parts.slice(0, -1)) addChunk([part]);
            waiting[first] = parts.at(-1)!;
            continue;
        }
        if (end < waiting.length) {
            end = findCut({ lines: waiting, first, end, fits });
        }

        addChunk(waiting.slice(first, end));
        first = end;
    }

    return chunks;

    /** Adds the chunk that holds these lines. */
    function addChunk(lines: readonly DiffLineType[]): void {
        const text = writeLines(lines);
        const paths = lines.flatMap(({ section }) => section.path ?? []);
        chunks.push({
            text,
            paths: [...new Set(paths)],
            start: lines[0]!.start,
            end: lines.at(-1)!.end,
            tokenCount: countTokens(text),
        });
    }
}

/**
 * Splits a line that does not fit into lines with the same sign that do,
 * between words where it can. Gives `undefined` when not even one character
 * fits.
 */
function splitLine(
    line: DiffLineType,
    fits: (part: readonly DiffLineType[]) => boolean,
    locale: string,
): DiffLineType[] | undefined {
    const sign = line.text.slice(
        0,
        line.hunk ? line.hunk.counts.length - 1 : 0,
    );
    const [, body = "", ending = ""] = /^([^]*?)(\r?\n(?:\\[^]*)?)?$/.exec(
        line.text,
    )!;
    const content = body.slice(sign.length);
    const lineEnd = ending.startsWith("\r") ? "\r\n" : "\n";
    const contentStart = line.end - ending.length - content.length;
    const characters = listCharacters(content, locale);
    const parts: DiffLineType[] = [];
    let from = 0;
    while (from < characters.length) {
        const start = characters[from]!.start;
        /** The part up to a character, which has the end of the line when it is the last. */
        const getPart = (to: number): DiffLineType => {
            const isLast = to === characters.length;
            const stop = characters[to - 1]!.end;

            return {
                ...line,
                text: `${sign}${content.slice(start, stop)}${isLast ? ending : lineEnd}`,
                start: from === 0 ? line.start : contentStart + start,
                end: isLast ? line.end : contentStart + stop,
            };
        };
        let end = findLastFit(from, characters.length, (candidate) =>
            fits([getPart(candidate)]),
        );
        if (end === from) return undefined;
        if (end < characters.length) {
            const middle = from + (end - from) / 2;
            for (let cut = end; cut > middle; cut -= 1) {
                const { start: at } = characters[cut - 1]!;
                if (/\s/.test(content.charAt(at))) {
                    end = cut;
                    break;
                }
            }
        }

        parts.push(getPart(end));
        from = end;
    }

    return parts.length === 0 ? undefined : parts;
}

/**
 * Finds the best place to end a chunk that can hold the lines up to `end`:
 * before a file, or before a hunk in the second half, that fits in the next
 * chunk whole, and otherwise beside an unchanged line in the second half.
 */
function findCut({
    lines,
    first,
    end,
    fits,
}: {
    lines: readonly DiffLineType[];
    first: number;
    end: number;
    fits: (part: readonly DiffLineType[]) => boolean;
}): number {
    const { section, hunk } = lines[end]!;
    const middle = first + (end - first) / 2;

    const fileStart = findRunStart((line) => line.section === section);
    if (fileStart > first && fitsWhole(fileStart, section.end)) {
        return fileStart;
    }

    const hunkStart = findRunStart((line) => line.hunk === hunk);
    if (hunk && hunkStart > middle && fitsWhole(hunkStart, hunk.end)) {
        return hunkStart;
    }

    for (let cut = end; cut > middle; cut -= 1) {
        if (isUnchanged(lines[cut - 1]!) || isUnchanged(lines[cut]!)) {
            return cut;
        }
    }

    return end;

    /** The first line of the run up to `end` that belongs together. */
    function findRunStart(belongs: (line: DiffLineType) => boolean): number {
        let start = end;
        while (start > first && belongs(lines[start - 1]!)) start -= 1;

        return start;
    }

    /** Whether the lines from `start` to `stop` fit alone. */
    function fitsWhole(start: number, stop: number): boolean {
        // It stops at the first lines that do not fit, because a file can be
        // much longer than a chunk.
        const last = findLastFit(start, stop, (candidate) =>
            fits(lines.slice(start, candidate)),
        );

        return last === stop;
    }
}
