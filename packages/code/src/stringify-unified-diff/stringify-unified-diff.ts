import type {
    UnifiedDiffFileType,
    UnifiedDiffHunkType,
} from "../parse-unified-diff/parse-unified-diff.type.js";
import { isChangeWithoutLines } from "../utils/file-change.util.js";
import { quoteGitPath } from "../utils/git-path.util.js";
import { readUnifiedDiff } from "../utils/unified-diff.util.js";

/** The mode written for a new or deleted file that states none. */
const defaultMode = "100644";

/**
 * Writes the files of a patch as unified diff text, the inverse of
 * `parseUnifiedDiff`. A caller can drop files or hunks, or edit paths
 * and lines, and write what is left.
 *
 * A file gets a `diff --git` line when its two paths are the same, when it is
 * binary, when it has a mode, a rename, a copy, or is new or deleted, and when
 * the file before it has no hunks. Any other file with a path gets only the
 * `---` and `+++` lines. Paths are written after `a/` and `b/`, a missing side
 * as `/dev/null`, and a path with characters outside printable ASCII, a quote
 * or a backslash is quoted as git quotes it. A file without paths is written as
 * hunks only. A new or deleted file without a mode gets `100644`.
 *
 * The line counts of a hunk come from its `lines`, not from `oldLines` and
 * `newLines`. `oldStart` is kept, and `newStart` follows from it and from the
 * hunks of the file written before. So `newStart` changes when an earlier
 * hunk is left out. `oldLines: 0` says that `oldStart` names the line before
 * the hunk, as git writes it.
 *
 * Reading the result with {@link parseUnifiedDiff} gives the same files, with
 * those counts, starts and modes. The text is not always the text that was
 * read: `index` and `similarity index` lines, mail and commit headers and the
 * contents of a binary file are not kept by the parser. A binary file is
 * written as a `Binary files ... differ` line, which cannot be applied.
 *
 * The result is `undefined` when a file cannot be written this way: it has a
 * `brokenHunkIndex`; a hunk has no added or removed line, or a line after one
 * marked `noNewlineAtEndOfFile` on the same side; it has no hunk and states
 * no change of its own; a rename or copy path differs from `oldPath` or
 * `newPath`; a line, heading or mode holds a line break; the list holds
 * several files and one of them has no paths; or the text would not read back
 * as the same files, as with some paths that end in a space or hold ` b/`.
 * Nothing throws and no input is mutated.
 *
 * @returns The diff text, `""` for an empty list, or `undefined`.
 * @example
 * const files = parseUnifiedDiff("diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\ndiff --git a/y.lock b/y.lock\nold mode 100644\nnew mode 100755\n")
 * stringifyUnifiedDiff(files.filter((file) => file.newPath !== "y.lock"))
 * // "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n"
 * @see {@link parseUnifiedDiff} Reads the files of a patch.
 * @see {@link formatUnifiedDiff} Writes the patch of two texts.
 * @see {@link applyUnifiedDiff} Applies one file of a patch.
 */
export function stringifyUnifiedDiff(
    files: readonly UnifiedDiffFileType[],
): string | undefined {
    // Hunks with no header of their own cannot be told apart from those of the
    // file before.
    const isAmbiguous =
        files.length > 1 &&
        files.some(
            ({ oldPath, newPath }) =>
                oldPath === undefined && newPath === undefined,
        );
    if (isAmbiguous || !files.every(canWrite)) return undefined;
    const written = files.map(renumberHunks);
    const text = written
        .map((file, index) => writeFile(file, written[index - 1]))
        .join("");

    // Reading the text back is the one test that nothing was lost or added.
    return readsAs(text, written) ? text : undefined;
}

/** Whether a file is complete and states a change git accepts. */
function canWrite(file: UnifiedDiffFileType): boolean {
    if (file.brokenHunkIndex !== undefined) return false;
    // A new file has no old side, and a deleted file no new side.
    if (file.isNewFile === true && file.oldPath !== undefined) return false;
    if (file.isDeletedFile === true && file.newPath !== undefined) return false;
    if (file.hunks.length === 0) {
        return file.isBinary === true || isChangeWithoutLines(file);
    }

    return file.isBinary !== true && canWriteHunks(file.hunks);
}

/**
 * Whether each hunk changes a line, and no line follows the one that ends its
 * side without a line break.
 */
function canWriteHunks(hunks: readonly UnifiedDiffHunkType[]): boolean {
    let isOldEnded = false;
    let isNewEnded = false;
    for (const { lines } of hunks) {
        if (lines.every((line) => line.type === "context")) return false;
        for (const { type, noNewlineAtEndOfFile } of lines) {
            const isOld = type !== "add";
            const isNew = type !== "remove";
            if ((isOld && isOldEnded) || (isNew && isNewEnded)) return false;
            if (noNewlineAtEndOfFile === true) {
                isOldEnded ||= isOld;
                isNewEnded ||= isNew;
            }
        }
    }

    return true;
}

/** The file with the counts and starts its hunk headers are written with. */
function renumberHunks(file: UnifiedDiffFileType): UnifiedDiffFileType {
    // How many lines the hunks before add to the file.
    let shift = 0;
    const hunks = file.hunks.map((hunk) => {
        const oldLines = hunk.lines.filter(({ type }) => type !== "add").length;
        const newLines = hunk.lines.filter(
            ({ type }) => type !== "remove",
        ).length;
        const oldBefore =
            hunk.oldLines === 0
                ? hunk.oldStart
                : Math.max(0, hunk.oldStart - 1);
        const newBefore = oldBefore + shift;
        shift += newLines - oldLines;

        return {
            ...hunk,
            oldStart: oldLines === 0 ? oldBefore : oldBefore + 1,
            oldLines,
            newStart: newLines === 0 ? newBefore : newBefore + 1,
            newLines,
        };
    });

    return { ...file, hunks };
}

/** The header lines and hunks of one file. `before` is the file written above it. */
function writeFile(
    file: UnifiedDiffFileType,
    before: UnifiedDiffFileType | undefined,
): string {
    const { oldPath, newPath, hunks } = file;
    const anyPath = newPath ?? oldPath;
    if (anyPath === undefined) return hunks.map(writeHunk).join("");

    const oldName = writeName("a/", oldPath);
    const newName = writeName("b/", newPath);
    let text = "";
    if (
        oldPath === newPath ||
        file.isBinary === true ||
        isChangeWithoutLines(file) ||
        // Path lines alone would be read as those of the file above.
        before?.hunks.length === 0
    ) {
        text += `diff --git ${writeName("a/", oldPath ?? anyPath)} ${writeName("b/", newPath ?? anyPath)}\n`;
        text += writeGitLines(file);
    }
    if (file.isBinary === true) {
        return `${text}Binary files ${oldName} and ${newName} differ\n`;
    }
    if (hunks.length === 0) return text;
    // Git ends a path that holds a space with a tab, to mark where it stops.
    const oldEnd = oldPath?.includes(" ") === true ? "\t" : "";
    const newEnd = newPath?.includes(" ") === true ? "\t" : "";

    return `${text}--- ${oldName}${oldEnd}\n+++ ${newName}${newEnd}\n${hunks.map(writeHunk).join("")}`;
}

/** One hunk, including its `@@` header. */
function writeHunk(hunk: UnifiedDiffHunkType): string {
    const heading = hunk.heading === "" ? "" : ` ${hunk.heading}`;
    const lines = hunk.lines.map((line) => {
        const marker =
            line.type === "context" ? " " : line.type === "add" ? "+" : "-";
        const end =
            line.noNewlineAtEndOfFile === true
                ? "\n\\ No newline at end of file\n"
                : "\n";

        return marker + line.text + end;
    });

    return `@@ -${writeRange(hunk.oldStart, hunk.oldLines)} +${writeRange(hunk.newStart, hunk.newLines)} @@${heading}\n${lines.join("")}`;
}

/** `prefix` and `path`, quoted when needed, or `/dev/null` for no path. */
function writeName(prefix: string, path: string | undefined): string {
    return path === undefined ? "/dev/null" : quoteGitPath(prefix + path);
}

/** The mode, rename and copy lines of a git diff, in the order of git. */
function writeGitLines(file: UnifiedDiffFileType): string {
    let text = "";
    if (file.isNewFile === true) {
        text += `new file mode ${file.newMode ?? defaultMode}\n`;
    } else if (file.isDeletedFile === true) {
        text += `deleted file mode ${file.oldMode ?? defaultMode}\n`;
    } else {
        if (file.oldMode !== undefined) text += `old mode ${file.oldMode}\n`;
        if (file.newMode !== undefined) text += `new mode ${file.newMode}\n`;
    }

    for (const [start, path] of [
        ["rename from", file.renameFrom],
        ["rename to", file.renameTo],
        ["copy from", file.copyFrom],
        ["copy to", file.copyTo],
    ]) {
        if (path !== undefined) text += `${start!} ${quoteGitPath(path)}\n`;
    }

    return text;
}

/** `start,count`, without `,1`. */
function writeRange(start: number, count: number): string {
    return count === 1 ? String(start) : `${String(start)},${String(count)}`;
}

/** Whether `text` reads as exactly these files. */
function readsAs(text: string, files: readonly UnifiedDiffFileType[]): boolean {
    const read = readUnifiedDiff(text);

    return (
        read.length === files.length &&
        files.every(
            (file, index) => describeFile(file) === describeFile(read[index]!),
        )
    );
}

/**
 * Everything of a file that its text states, as one string. An absent flag
 * equals `false`, and an absent mode of a new or deleted file equals the one
 * that is written.
 */
function describeFile(file: UnifiedDiffFileType): string {
    return JSON.stringify([
        file.oldPath,
        file.newPath,
        file.isDeletedFile === true
            ? (file.oldMode ?? defaultMode)
            : file.oldMode,
        file.isNewFile === true ? (file.newMode ?? defaultMode) : file.newMode,
        file.isNewFile === true,
        file.isDeletedFile === true,
        file.renameFrom,
        file.renameTo,
        file.copyFrom,
        file.copyTo,
        file.isBinary === true,
        file.brokenHunkIndex,
        file.hunks.map((hunk) => [
            hunk.oldStart,
            hunk.oldLines,
            hunk.newStart,
            hunk.newLines,
            hunk.heading,
            hunk.lines.map((line) => [
                line.type,
                line.text,
                line.noNewlineAtEndOfFile === true,
            ]),
        ]),
    ]);
}
