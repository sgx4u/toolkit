import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { CountTokensType } from "../types/chunk.type.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import {
    isUnchanged,
    listDiffLines,
    writeBody,
} from "../utils/diff-lines.util.js";
import type { DiffLineType, SectionType } from "../utils/diff-lines.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import type {
    DiffTruncationOmittedType,
    TruncateDiffToTokensArgumentsType,
    TruncateDiffToTokensResultType,
} from "./truncate-diff-to-tokens.type.js";

/** Lines that follow each other in one hunk, or outside any. */
type BlockType = {
    lines: DiffLineType[];
    /** The token count of the block written alone. */
    tokens: number;
};

/** A file of the diff, or the text between two files. */
type FileType = {
    section: SectionType;
    blocks: BlockType[];
    headerTokens: number;
    /** The token count of all its blocks. */
    bodyTokens: number;
};

/** The lines kept of each file that is in the result. */
type KeptType = Map<FileType, DiffLineType[][]>;

/**
 * Shortens a unified diff to a token limit, sharing the room between its files
 * and saying what was left out.
 *
 * Use it to give a model a whole change in one prompt, such as for a commit
 * message or a pull request description. A diff that fits is returned
 * unchanged. Otherwise the result keeps the header of every file it can, and
 * shares the room that is left between the files: a small file stays whole,
 * and what it does not use goes to the larger ones. In a file that does not fit
 * its share, the whole hunks that fit are kept first, in order, then the first
 * lines of the first hunk left out, cut beside an unchanged line where it can.
 * Those lines hold at least one added or removed line. A line is never cut in
 * two. The `@@` line of a cut hunk has the line numbers and counts of its part.
 * When the headers alone do not fit, whole files are left out: going through
 * the diff, each header that still fits is kept.
 *
 * It reads what {@link chunkDiff} reads. Text outside the files, such as a
 * commit message, shares the room as a file does and is cut between lines.
 * Hunks with no file header have no path, so they are in neither list of
 * paths. No file is skipped for its name: drop lockfiles and generated files
 * before the call. The marker comes after the kept part, outside every hunk,
 * and is returned alone when nothing is kept. The input is not mutated.
 *
 * @returns The shortened diff, its token count, and the files that lost lines.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `maxTokens` is below the token count of the marker alone.
 * @example
 * const countTokens = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
 * const diff = "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n--- a/y\n+++ b/y\n@@ -1,4 +1,4 @@\n-c\n+d\n e\n f\n g\n";
 * truncateDiffToTokens({ diff, maxTokens: 22, countTokens, marker: () => "[cut]" })
 * // { diff: "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n--- a/y\n+++ b/y\n@@ -1,2 +1,2 @@\n-c\n+d\n e\n[cut]", truncated: true, tokenCount: 22, cutPaths: ["y"], omittedPaths: [] }
 * @see {@link chunkDiff} Splits a diff into chunks instead of cutting it.
 * @see {@link truncateTextToTokens} Shortens a text to a token limit.
 */
export function truncateDiffToTokens({
    diff,
    maxTokens,
    countTokens = estimateTokenCount,
    marker = writeDefaultMarker,
}: TruncateDiffToTokensArgumentsType): TruncateDiffToTokensResultType {
    assertMaxTokens("truncateDiffToTokens", maxTokens);
    const totalTokens = countTokens(diff);
    if (totalTokens <= maxTokens) {
        return {
            diff,
            truncated: false,
            tokenCount: totalTokens,
            cutPaths: [],
            omittedPaths: [],
        };
    }

    const files = listFiles(diff, countTokens);
    const build = (kept: KeptType): TruncateDiffToTokensResultType => {
        const text = writeKept(files, kept);
        const { isLossy, cutPaths, omittedPaths } = listLosses(files, kept);
        const note = isLossy
            ? marker({
                  files: omittedPaths.length,
                  tokens: totalTokens - countTokens(text),
              })
            : "";
        const lineEnd =
            text === "" || text.endsWith("\n") || note === "" ? "" : "\n";
        const result = `${text}${lineEnd}${note}`;

        return {
            diff: result,
            truncated: true,
            tokenCount: countTokens(result),
            cutPaths,
            omittedPaths,
        };
    };

    const nothing = build(new Map());
    if (nothing.tokenCount > maxTokens) {
        throw new RangeError(
            `truncateDiffToTokens: maxTokens must be at least the token count of the marker, received ${maxTokens}`,
        );
    }

    let room = maxTokens - nothing.tokenCount;
    let step = 0;
    while (room > 0) {
        const result = build(selectLines(files, room, countTokens));
        if (result.tokenCount <= maxTokens) return result;
        // The parts are counted alone, and a counter can give more for them
        // joined. The step doubles, so there are few tries.
        step = Math.max(result.tokenCount - maxTokens, step * 2);
        room -= step;
    }

    return nothing;
}

/** Reads the files of a diff and counts their headers and blocks. */
function listFiles(diff: string, countTokens: CountTokensType): FileType[] {
    const files: FileType[] = [];
    let block: DiffLineType[] = [];
    for (const line of listDiffLines(diff)) {
        const last = block.at(-1);
        if (line.section !== last?.section) {
            const { header } = line.section;
            files.push({
                section: line.section,
                blocks: [],
                headerTokens: header === "" ? 0 : countTokens(header),
                bodyTokens: 0,
            });
        }
        if (line.section !== last?.section || line.hunk !== last.hunk) {
            block = [];
            files.at(-1)!.blocks.push({ lines: block, tokens: 0 });
        }

        block.push(line);
    }
    for (const file of files) {
        for (const current of file.blocks) {
            current.tokens = countTokens(writeBody(current.lines));
            file.bodyTokens += current.tokens;
        }
    }

    return files;
}

/** Writes the kept files as a diff, in the order of the input. */
function writeKept(files: readonly FileType[], kept: KeptType): string {
    return files
        .flatMap((file) => {
            const parts = kept.get(file);

            return parts ? [file.section.header, ...parts.map(writeBody)] : [];
        })
        .join("");
}

/** Tells whether lines were left out, and from which files. */
function listLosses(
    files: readonly FileType[],
    kept: KeptType,
): { isLossy: boolean; cutPaths: string[]; omittedPaths: string[] } {
    let isLossy = false;
    const present = new Set<string>();
    const lossy = new Set<string>();
    for (const file of files) {
        const { header, path } = file.section;
        const parts = kept.get(file);
        const keptCount = parts?.reduce((sum, part) => sum + part.length, 0);
        const count = file.blocks.reduce(
            (sum, block) => sum + block.lines.length,
            0,
        );
        const isWhole = keptCount === count;
        isLossy ||= !isWhole;
        if (path === undefined) continue;
        if (!isWhole) lossy.add(path);
        if (parts && (header !== "" || parts.length > 0)) present.add(path);
    }

    // A path can be in more than one commit of `git log -p`.
    const paths = [...lossy];

    return {
        isLossy,
        cutPaths: paths.filter((path) => present.has(path)),
        omittedPaths: paths.filter((path) => !present.has(path)),
    };
}

/**
 * Picks the lines to keep in `room` tokens: the headers that fit, then an equal
 * share of the rest for each file, the smallest file first, so what one leaves
 * goes to the larger ones.
 */
function selectLines(
    files: readonly FileType[],
    room: number,
    countTokens: CountTokensType,
): KeptType {
    const kept: KeptType = new Map();
    let left = room;
    for (const file of files) {
        if (file.headerTokens > left) continue;
        left -= file.headerTokens;
        kept.set(file, []);
    }

    const waiting = [...kept.keys()].sort(
        (first, second) => first.bodyTokens - second.bodyTokens,
    );
    waiting.forEach((file, index) => {
        const share = left / (waiting.length - index);
        const { lines, tokens } = selectBlocks(file, share, countTokens);
        kept.set(file, lines);
        left -= tokens;
    });

    return kept;
}

/**
 * Keeps the whole blocks of a file that fit in `share` tokens, then the start
 * of the first one that does not.
 */
function selectBlocks(
    { section, blocks }: FileType,
    share: number,
    countTokens: CountTokensType,
): { lines: DiffLineType[][]; tokens: number } {
    let tokens = 0;
    let skipped: BlockType | undefined;
    const parts = new Map<BlockType, DiffLineType[]>();
    for (const block of blocks) {
        if (tokens + block.tokens <= share) {
            parts.set(block, block.lines);
            tokens += block.tokens;
        } else {
            skipped ??= block;
        }
    }

    // Outside a hunk, a file holds only the data of a binary patch, which is
    // of no use in part.
    const canCut =
        skipped !== undefined &&
        (skipped.lines[0]!.hunk !== undefined || section.header === "");
    if (canCut) {
        const part = cutBlock(skipped!.lines, share - tokens, countTokens);
        if (part.length > 0) {
            parts.set(skipped!, part);
            tokens += countTokens(writeBody(part));
        }
    }

    return {
        lines: blocks.flatMap((block) => {
            const part = parts.get(block);

            return part ? [part] : [];
        }),
        tokens,
    };
}

/**
 * Gives the first lines of a block that fit in `room` tokens, ending beside an
 * unchanged line in their second half where it can. Gives none when the lines
 * of a hunk that fit hold no change.
 */
function cutBlock(
    lines: readonly DiffLineType[],
    room: number,
    countTokens: CountTokensType,
): DiffLineType[] {
    const end = findLastFit(
        0,
        lines.length,
        (candidate) =>
            countTokens(writeBody(lines.slice(0, candidate))) <= room,
    );
    if (lines[0]!.hunk === undefined) return lines.slice(0, end);

    const first = lines.findIndex((line) => !isUnchanged(line));
    if (end <= first) return [];
    for (let cut = end; cut > Math.max(first, end / 2); cut -= 1) {
        if (isUnchanged(lines[cut - 1]!) || isUnchanged(lines[cut]!)) {
            return lines.slice(0, cut);
        }
    }

    return lines.slice(0, end);
}

/** Writes the default note: what was left out, in square brackets. */
function writeDefaultMarker({
    files,
    tokens,
}: DiffTruncationOmittedType): string {
    const names = files === 1 ? "file" : "files";
    const lost = files === 0 ? "" : `${files} ${names} left out, `;

    return `[truncated: ${lost}~${tokens} tokens omitted]`;
}
