import { toCount } from "./count.util.js";
import { isChangeWithoutLines } from "./file-change.util.js";
import { hasOnlyCrlfLineEnds } from "./line-end.util.js";
import { findMatches } from "./match.util.js";
import { readUnifiedDiff } from "./unified-diff.util.js";
import type {
    ApplyUnifiedDiffArgumentsType,
    ApplyUnifiedDiffResultType,
} from "../apply-unified-diff/apply-unified-diff.type.js";
import type {
    UnifiedDiffFileType,
    UnifiedDiffHunkType,
} from "../parse-unified-diff/parse-unified-diff.type.js";

/** Applies the patch to `text`, or takes it back when `isReversed` is `true`. */
export function applyPatch({
    text,
    patch,
    maxOffset,
    isReversed,
}: ApplyUnifiedDiffArgumentsType & {
    isReversed: boolean;
}): ApplyUnifiedDiffResultType {
    if (typeof patch === "string" && patch.trim() === "") {
        return { applied: true, text };
    }

    const read = readPatchFile(patch);
    if (typeof read === "number") return { applied: false, hunkIndex: read };

    // An empty file that is added or deleted leaves no text on either side.
    const isFileAddedOrDeleted =
        read.isNewFile === true || read.isDeletedFile === true;
    if (text !== "" && isFileAddedOrDeleted && read.hunks.length === 0) {
        return { applied: false, hunkIndex: 0 };
    }

    const hunks = isReversed ? read.hunks.map(reverseHunk) : read.hunks;
    // With no old file, a `@@ -0,0` hunk creates the file, so it needs no text.
    const oldPath = isReversed ? read.newPath : read.oldPath;
    if (text !== "" && oldPath === undefined) {
        const hunkIndex = hunks.findIndex(
            (hunk) => hunk.oldStart === 0 && hunk.oldLines === 0,
        );
        if (hunkIndex >= 0) return { applied: false, hunkIndex };
    }

    const newPath = isReversed ? read.oldPath : read.newPath;
    const isDeletion = newPath === undefined && oldPath !== undefined;
    const applied = takesCrlfEndings(text, hunks)
        ? applyCrlfHunks(text, hunks, maxOffset)
        : applyHunks(text, hunks, maxOffset);
    // A patch that deletes the file must not leave a part of it.
    if (isDeletion && applied.applied && applied.text !== "") {
        return { applied: false, hunkIndex: 0 };
    }

    return applied;
}

/**
 * The one file of a patch, or the index of the hunk that makes it unusable.
 */
function readPatchFile(
    patch: string | UnifiedDiffFileType,
): UnifiedDiffFileType | number {
    let file: UnifiedDiffFileType;
    if (typeof patch === "string") {
        const [first, ...others] = readUnifiedDiff(patch);
        if (first === undefined || others.length > 0) return 0;
        file = first;
    } else {
        file = patch;
    }
    if (file.brokenHunkIndex !== undefined) return file.brokenHunkIndex;
    // Only an object the caller made or changed can have such a hunk here.
    const shortIndex = file.hunks.findIndex(isShortHunk);
    if (shortIndex >= 0) return shortIndex;
    // With no hunk there must be a change git states without lines. A binary
    // change has no lines to apply.
    if (
        file.hunks.length === 0 &&
        (file.isBinary === true || !isChangeWithoutLines(file))
    ) {
        return 0;
    }

    return file;
}

/** Whether a hunk object has fewer lines than one of its counts states. */
function isShortHunk({
    oldLines,
    newLines,
    lines,
}: UnifiedDiffHunkType): boolean {
    return (
        lines.filter((line) => line.type !== "add").length < oldLines ||
        lines.filter((line) => line.type !== "remove").length < newLines
    );
}

/** The hunk that turns the new side back into the old side. */
function reverseHunk(hunk: UnifiedDiffHunkType): UnifiedDiffHunkType {
    return {
        oldStart: hunk.newStart,
        oldLines: hunk.newLines,
        newStart: hunk.oldStart,
        newLines: hunk.oldLines,
        heading: hunk.heading,
        lines: hunk.lines.map((line) => ({
            ...line,
            type:
                line.type === "add"
                    ? "remove"
                    : line.type === "remove"
                      ? "add"
                      : "context",
        })),
    };
}

/**
 * Whether the line ends of `text` are all `\r\n` and the hunks are written
 * without them. A patch with no old line, or with a `\r` on a line, says
 * itself which line ends it means.
 */
function takesCrlfEndings(
    text: string,
    hunks: readonly UnifiedDiffHunkType[],
): boolean {
    return (
        hasOnlyCrlfLineEnds(text) &&
        hunks.some((hunk) =>
            hunk.lines.some(
                (line) =>
                    line.type !== "add" && line.noNewlineAtEndOfFile !== true,
            ),
        ) &&
        hunks.every((hunk) =>
            hunk.lines.every((line) => !line.text.endsWith("\r")),
        )
    );
}

/** Applies hunks written with LF to a text whose line ends are all CRLF. */
function applyCrlfHunks(
    text: string,
    hunks: readonly UnifiedDiffHunkType[],
    maxOffset: number | undefined,
): ApplyUnifiedDiffResultType {
    const result = applyHunks(text.replaceAll("\r\n", "\n"), hunks, maxOffset);
    if (!result.applied) return result;

    return { applied: true, text: result.text.replaceAll("\n", "\r\n") };
}

/**
 * Applies the hunks in order, or gives the index of the first that fails. The
 * result is built once, so the time grows with the text and not with the
 * text times the hunks.
 */
function applyHunks(
    text: string,
    hunks: readonly UnifiedDiffHunkType[],
    maxOffset: number | undefined,
): ApplyUnifiedDiffResultType {
    const limit = toCount(maxOffset ?? Number.POSITIVE_INFINITY);
    const lines = splitApplyLines(text);
    const result: string[] = [];
    // The lines of the text before this index are in the result or replaced.
    let done = 0;
    // How far the hunk before was from its stated line.
    let offset = 0;
    let reachedEnd = false;
    for (let hunkIndex = 0; hunkIndex < hunks.length; hunkIndex += 1) {
        const hunk = hunks[hunkIndex] as UnifiedDiffHunkType;
        const stated =
            hunk.oldLines === 0
                ? hunk.oldStart
                : Math.max(0, hunk.oldStart - 1);
        const oldLines = hunk.lines
            .filter((line) => line.type !== "add")
            .map((line) => line.text);
        // With no line to match, a place far past the end would be a guess.
        const isPastEnd =
            oldLines.length === 0 && stated - lines.length > Math.abs(offset);
        const found = isPastEnd
            ? undefined
            : findHunk(lines, oldLines, stated + offset, limit, done);
        if (found === undefined) return { applied: false, hunkIndex };
        offset = found - stated;
        for (; done < found; done += 1) result.push(lines[done] as string);
        addNewLines(result, lines, hunk, found);
        done = found + oldLines.length;
        reachedEnd = done === lines.length;
    }
    for (; done < lines.length; done += 1) result.push(lines[done] as string);
    if (result.length === 0) return { applied: true, text: "" };
    const lastHunk = reachedEnd ? hunks[hunks.length - 1] : undefined;
    const isEnded = endsWithNewline(text, lastHunk);

    return { applied: true, text: result.join("\n") + (isEnded ? "\n" : "") };
}

/** Lines of `text` split on `\n`, keeping `\r`. */
function splitApplyLines(text: string): string[] {
    const lines = text.split("\n");
    if (text === "" || text.endsWith("\n")) lines.pop();

    return lines;
}

/**
 * Nearest start to `expected` where `oldLines` match, the earlier one of two
 * as near. Only starts inside the text are tried, however large the other
 * numbers are. A window around `expected` is searched and doubled, so the time
 * stays linear also on repeated lines.
 */
function findHunk(
    lines: readonly string[],
    oldLines: readonly string[],
    expected: number,
    maxOffset: number,
    minimumStart: number,
): number | undefined {
    const low = Math.max(minimumStart, expected - maxOffset);
    const high = Math.min(lines.length - oldLines.length, expected + maxOffset);
    if (low > high) return undefined;
    const center = Math.min(Math.max(expected, low), high);
    if (oldLines.every((line, index) => lines[center + index] === line)) {
        return center;
    }

    for (let radius = oldLines.length + 64; ; radius *= 2) {
        const first = Math.max(low, center - radius);
        const last = Math.min(high, center + radius);
        const window = lines.slice(first, last + oldLines.length);
        let nearest: number | undefined;
        for (const match of findMatches(window, oldLines)) {
            const start = first + match;
            if (
                nearest === undefined ||
                Math.abs(start - expected) < Math.abs(nearest - expected)
            ) {
                nearest = start;
            }
        }

        if (nearest !== undefined || (first === low && last === high)) {
            return nearest;
        }
    }
}

/**
 * Adds the new-side lines of a hunk to `result`, with context lines taken
 * from the text.
 */
function addNewLines(
    result: string[],
    lines: readonly string[],
    hunk: UnifiedDiffHunkType,
    found: number,
): void {
    let oldIndex = found;
    for (const line of hunk.lines) {
        if (line.type === "add") {
            result.push(line.text);
            continue;
        }
        if (line.type === "context") result.push(lines[oldIndex] as string);
        oldIndex += 1;
    }
}

/**
 * Whether the result ends with `\n`. `lastHunk` is the hunk that reached the
 * end of `text`, if one did: its `\ No newline at end of file` markers say
 * how the end changes. Otherwise the end stays as it was, and an empty text
 * gets a `\n`.
 */
function endsWithNewline(
    text: string,
    lastHunk: UnifiedDiffHunkType | undefined,
): boolean {
    const backwards = [...(lastHunk?.lines ?? [])].reverse();
    const newLast = backwards.find((line) => line.type !== "remove");
    if (newLast?.noNewlineAtEndOfFile === true) return false;
    const oldLast = backwards.find((line) => line.type !== "add");

    return (
        oldLast?.noNewlineAtEndOfFile === true ||
        text === "" ||
        text.endsWith("\n")
    );
}
