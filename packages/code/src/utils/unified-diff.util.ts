import { unquoteGitPath } from "./git-path.util.js";
import { hasOnlyCrlfLineEnds } from "./line-end.util.js";
import type {
    UnifiedDiffFileType,
    UnifiedDiffHunkType,
    UnifiedDiffLineType,
} from "../parse-unified-diff/parse-unified-diff.type.js";

/** What the old and the new path of a file start with. */
type PathPrefixesType = readonly [old: string, new: string];

const standardPrefixes: PathPrefixesType = ["a/", "b/"];

/** The start of a file in a git diff; the last two are of a merge or conflict. */
const gitHeaderPattern = /^diff --(git|cc|combined) /u;

/**
 * The most empty lines the hunks of one diff may have lost at their ends,
 * together. It keeps the counts in the headers from building a huge list.
 */
const maximumLostLines = 1_000;

/**
 * What git may write before the new path, for each start of the old path:
 * `a/` and `b/`, which `-R` swaps, or with `diff.mnemonicPrefix` two of `c/`,
 * `i/`, `o/` and `w/`, and `1/` and `2/` for `--no-index`.
 */
const prefixPairs = new Map([
    ["a/", ["b/"]],
    ["b/", ["a/"]],
    ["1/", ["2/"]],
    ["2/", ["1/"]],
    ["c/", ["i/", "o/", "w/"]],
    ["i/", ["c/", "o/", "w/"]],
    ["o/", ["c/", "i/", "w/"]],
    ["w/", ["c/", "i/", "o/"]],
]);

/**
 * Reads every file of a unified diff. A diff that starts with a `@@` line is
 * one file without paths. Text that is not a diff gives `[]`.
 */
export function readUnifiedDiff(text: string): UnifiedDiffFileType[] {
    // PowerShell writes a byte order mark before a diff it redirects to a file.
    const lines = splitDiffLines(text.replace(/^\uFEFF/, ""));
    const isOnlyHunks = lines.find((line) => line !== "")?.startsWith("@@");
    const isGitDiff = lines.some(isGitHeader);
    const files: UnifiedDiffFileType[] = [];
    // The file the lines belong to, which is in `files` from its start on.
    let current: UnifiedDiffFileType | undefined;
    let prefixes = standardPrefixes;
    let index = 0;
    // The next file or hunk header, found again only once it is passed.
    let nextStop = 0;
    let lostLinesLeft = maximumLostLines;
    while (index < lines.length) {
        const line = lines[index] as string;
        if (isGitHeader(line)) {
            current = addFile(files);
            prefixes = readGitHeader(current, line);
            index += 1;
            continue;
        }

        // A `--- ` line with no `+++ ` line after it names no file.
        const nextLine = lines[index + 1];
        if (line.startsWith("--- ") && nextLine?.startsWith("+++ ") === true) {
            if (current === undefined || current.hunks.length > 0) {
                current = addFile(files);
                prefixes = standardPrefixes;
            }
            // The lines of a rename or copy have stated the path exactly.
            if ((current.renameFrom ?? current.copyFrom) === undefined) {
                current.oldPath = readDiffPath(line.slice(4), prefixes[0]);
            }
            if ((current.renameTo ?? current.copyTo) === undefined) {
                current.newPath = readDiffPath(nextLine.slice(4), prefixes[1]);
            }

            index += 2;
            continue;
        }

        // Inside a git diff this line belongs to the `diff --git` above it.
        const binaryFile = isGitDiff ? undefined : readBinaryFile(line);
        if (binaryFile !== undefined) {
            files.push(binaryFile);
            current = undefined;
            index += 1;
            continue;
        }

        // What follows the end of a mail or commit is not part of the file.
        if (isMailSignature(lines, index) || isLogHeader(line)) {
            current = undefined;
        }

        if (current === undefined) {
            if (isOnlyHunks === true && line.startsWith("@@")) {
                current = addFile(files);
            } else {
                index += 1;
                continue;
            }
        }

        if (readGitMeta(current, line)) {
            prefixes = keepRealPaths(current, prefixes);
            index += 1;
            continue;
        }

        if (line.startsWith("@@")) {
            const hunk = readHunk(lines, index, lostLinesLeft);
            if (hunk === undefined) {
                current.brokenHunkIndex ??= current.hunks.length;
                // A combined diff cannot be read, but the next file can.
                if (!line.startsWith("@@@")) break;
                index = skipCombinedHunk(lines, index);
                continue;
            }
            if (!hunk.isComplete) {
                current.brokenHunkIndex ??= current.hunks.length;
            }

            current.hunks.push(hunk.hunk);
            lostLinesLeft -= hunk.lostCount;
            index = hunk.next;
            continue;
        }

        // `git log` writes the next message right after a diff. A hunk with a
        // wrong count goes on with its own markers, so it is not passed over.
        if (isGitDiff && isProse(line)) {
            if (nextStop <= index) nextStop = findNextHeader(lines, index);
            if (isGitHeader(lines[nextStop] ?? "")) {
                index = nextStop;
                continue;
            }
        }

        // A changed line outside a hunk is a part of the patch nothing reads.
        if (isChangedLine(lines, index) && current.isBinary !== true) {
            current.brokenHunkIndex ??= Math.max(0, current.hunks.length - 1);
        }

        index += 1;
    }

    return files.filter(
        (file) =>
            file.hunks.length > 0 ||
            file.isBinary === true ||
            file.renameFrom !== undefined ||
            file.oldPath !== undefined ||
            file.newPath !== undefined,
    );
}

/**
 * Splits diff text on `\n`, dropping a final empty line. A `\r` stays in
 * the line unless every `\n` in the diff is part of a `\r\n` line end, in
 * which case that `\r` is the diff's own line end and is stripped.
 */
function splitDiffLines(text: string): string[] {
    const lines = text.split("\n");
    if (lines.at(-1) === "") lines.pop();
    if (!hasOnlyCrlfLineEnds(text)) return lines;

    return lines.map((line) =>
        line.endsWith("\r") ? line.slice(0, -1) : line,
    );
}

/** Whether `line` starts a file of a git diff. */
function isGitHeader(line: string): boolean {
    return gitHeaderPattern.test(line);
}

/** Adds a file with no paths and no hunks to `files`, and gives it. */
function addFile(files: UnifiedDiffFileType[]): UnifiedDiffFileType {
    const file: UnifiedDiffFileType = {
        oldPath: undefined,
        newPath: undefined,
        hunks: [],
    };
    files.push(file);

    return file;
}

/**
 * Reads the paths of the line that starts a file and gives the prefixes. A
 * combined diff names its one path without a prefix.
 */
function readGitHeader(
    file: UnifiedDiffFileType,
    line: string,
): PathPrefixesType {
    const rest = line.replace(gitHeaderPattern, "");
    if (!line.startsWith("diff --git ")) {
        file.oldPath = unquoteGitPath(rest);
        file.newPath = file.oldPath;

        return standardPrefixes;
    }

    const paths = splitGitPaths(rest);
    if (paths === undefined) return standardPrefixes;
    const oldPath = unquoteGitPath(paths[0]);
    const newPath = unquoteGitPath(paths[1]);
    const prefixes = findPathPrefixes(oldPath, newPath);
    file.oldPath = stripPrefix(oldPath, prefixes[0]);
    file.newPath = stripPrefix(newPath, prefixes[1]);

    return prefixes;
}

/** Splits the two paths of a `diff --git` line. */
function splitGitPaths(rest: string): [string, string] | undefined {
    // Git quotes each path on its own, so either side may be the quoted one.
    if (rest.startsWith('"')) {
        const first = /^"[^"\\]*(?:\\[^][^"\\]*)*"/u.exec(rest)?.[0];
        if (first === undefined) return undefined;

        return [first, rest.slice(first.length + 1)];
    }

    const quote = rest.indexOf(' "');
    if (quote >= 0 && rest.endsWith('"')) {
        return [rest.slice(0, quote), rest.slice(quote + 1)];
    }

    const split = splitRepeatedPath(rest) ?? splitPrefixedPaths(rest);
    if (split !== undefined) return split;
    const space = rest.indexOf(" b/");
    if (space < 0) return undefined;

    return [rest.slice(0, space), rest.slice(space + 1)];
}

/**
 * Splits one path written twice: as it is with `diff.noprefix`, or after two
 * different prefixes. Such a path may hold ` b/`.
 */
function splitRepeatedPath(rest: string): [string, string] | undefined {
    const middle = (rest.length - 1) / 2;
    if (rest.charAt(middle) !== " ") return undefined;
    const first = rest.slice(0, middle);
    const second = rest.slice(middle + 1);
    const isRepeated =
        first === second ||
        (first.slice(2) === second.slice(2) && hasPrefixPair(first, second));

    return isRepeated ? [first, second] : undefined;
}

/**
 * Splits `a/<path> b/<path>` or another pair of prefixes at the last space
 * that can start the second path. Plain string search keeps it linear where a
 * backtracking pattern is quadratic.
 */
function splitPrefixedPaths(rest: string): [string, string] | undefined {
    const seconds = prefixPairs.get(rest.slice(0, 2)) ?? [];
    const space = Math.max(
        -1,
        ...seconds.map((prefix) => rest.lastIndexOf(` ${prefix}`)),
    );
    if (space < 2) return undefined;

    return [rest.slice(0, space), rest.slice(space + 1)];
}

/** Whether two paths start with a pair of prefixes git writes. */
function hasPrefixPair(oldPath: string, newPath: string): boolean {
    const seconds = prefixPairs.get(oldPath.slice(0, 2));

    return seconds?.includes(newPath.slice(0, 2)) === true;
}

/**
 * What the two paths of a `diff --git` line start with: nothing when both are
 * the same, a pair of prefixes git writes, or else `a/` and `b/`.
 */
function findPathPrefixes(oldPath: string, newPath: string): PathPrefixesType {
    if (oldPath === newPath) return ["", ""];

    return hasPrefixPair(oldPath, newPath)
        ? [oldPath.slice(0, 2), newPath.slice(0, 2)]
        : standardPrefixes;
}

/** Reads a `---` or `+++` path. */
function readDiffPath(raw: string, prefix: string): string | undefined {
    const tab = raw.indexOf("\t");
    const trimmed = (tab < 0 ? raw : raw.slice(0, tab)).trimEnd();
    const path = unquoteGitPath(trimmed);
    if (path === "/dev/null") return undefined;

    return stripPrefix(path, prefix);
}

/** The file of a `Binary files <old> and <new> differ` line of `diff`. */
function readBinaryFile(line: string): UnifiedDiffFileType | undefined {
    const start = "Binary files ";
    const end = " differ";
    if (!line.startsWith(start) || !line.endsWith(end)) return undefined;
    const names = line.slice(start.length, -end.length).split(" and ");
    if (names.length < 2) return undefined;
    // A name may hold ` and `, and then both paths hold it as often.
    const middle = Math.floor(names.length / 2);

    return {
        oldPath: readDiffPath(names.slice(0, middle).join(" and "), "a/"),
        newPath: readDiffPath(names.slice(middle).join(" and "), "b/"),
        hunks: [],
        isBinary: true,
    };
}

/** Whether the `-- ` that `git format-patch` writes last is at `index`. */
function isMailSignature(lines: readonly string[], index: number): boolean {
    return lines[index] === "-- " && !isHunkLine(lines[index + 1] ?? "");
}

/** Whether `line` starts a commit of `git log` or a mail of a patch series. */
function isLogHeader(line: string): boolean {
    return /^(?:From|commit) [0-9a-f]{40}/u.test(line);
}

/** Reads a git metadata line. Returns whether the line was consumed. */
function readGitMeta(file: UnifiedDiffFileType, line: string): boolean {
    if (/^(?:Binary files |GIT binary patch)/u.test(line)) {
        file.isBinary = true;

        return true;
    }

    const match =
        /^(index|(?:dis)?similarity index|(?:new file|deleted file|old|new) mode|(?:rename|copy) (?:from|to)) (.*)$/su.exec(
            line,
        );
    if (match === null) return false;
    const [, field, value = ""] = match;
    if (field === "new file mode") {
        file.isNewFile = true;
        file.oldPath = undefined;
        file.newMode = value;
    } else if (field === "deleted file mode") {
        file.isDeletedFile = true;
        file.newPath = undefined;
        file.oldMode = value;
    } else if (field === "old mode") file.oldMode = value;
    else if (field === "new mode") file.newMode = value;
    else if (field === "rename from") file.renameFrom = unquoteGitPath(value);
    else if (field === "rename to") file.renameTo = unquoteGitPath(value);
    else if (field === "copy from") file.copyFrom = unquoteGitPath(value);
    else if (field === "copy to") file.copyTo = unquoteGitPath(value);

    return true;
}

/**
 * Takes the paths of a rename or copy from its own lines, which state them
 * exactly. A path that starts with a prefix shows that the prefix is a folder
 * of it, and the prefixes that are left are given.
 */
function keepRealPaths(
    file: UnifiedDiffFileType,
    [oldPrefix, newPrefix]: PathPrefixesType,
): PathPrefixesType {
    const from = file.renameFrom ?? file.copyFrom;
    const to = file.renameTo ?? file.copyTo;
    if (from !== undefined) {
        if (from === `${oldPrefix}${file.oldPath ?? ""}`) oldPrefix = "";
        file.oldPath = from;
    }
    if (to !== undefined) {
        if (to === `${newPrefix}${file.newPath ?? ""}`) newPrefix = "";
        file.newPath = to;
    }

    return [oldPrefix, newPrefix];
}

/** Removes `prefix` when present. */
function stripPrefix(path: string, prefix: string): string {
    return path.startsWith(prefix) ? path.slice(prefix.length) : path;
}

/**
 * Reads one hunk starting at `start`, or `undefined` when its header cannot
 * be read. It ends when it has the lines its header states. A hunk short by
 * as much on both sides, at most `maximumLost`, gets the empty context lines
 * it lost at its end; `lostCount` is how many.
 */
function readHunk(
    lines: readonly string[],
    start: number,
    maximumLost: number,
):
    | {
          hunk: UnifiedDiffHunkType;
          next: number;
          isComplete: boolean;
          lostCount: number;
      }
    | undefined {
    const header = lines[start] as string;
    const match = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@([\s\S]*)$/u.exec(
        header,
    );
    if (match === null) return undefined;

    const hunk: UnifiedDiffHunkType = {
        oldStart: Number(match[1]),
        oldLines: match[2] === undefined ? 1 : Number(match[2]),
        newStart: Number(match[3]),
        newLines: match[4] === undefined ? 1 : Number(match[4]),
        heading: (match[5] ?? "").replace(/^ /u, ""),
        lines: [],
    };

    let index = start + 1;
    let oldSeen = 0;
    let newSeen = 0;
    while (index < lines.length) {
        const line = lines[index] as string;
        if (line === "\\ No newline at end of file") {
            const last = hunk.lines[hunk.lines.length - 1];
            if (last !== undefined) last.noNewlineAtEndOfFile = true;
            index += 1;
            continue;
        }
        if (oldSeen >= hunk.oldLines && newSeen >= hunk.newLines) break;
        // A blank context line often loses its leading space.
        const isBlankContext =
            line === "" && oldSeen < hunk.oldLines && newSeen < hunk.newLines;
        if (!isBlankContext && !isHunkLine(line)) break;
        // A removed line that starts with `-- ` reads `--- `, so it is a file
        // header only once the hunk needs no more old lines.
        if (oldSeen >= hunk.oldLines && isFileHeader(lines, index)) break;

        const marker = isBlankContext ? " " : line.charAt(0);
        const entry: UnifiedDiffLineType = {
            type:
                marker === " " ? "context" : marker === "+" ? "add" : "remove",
            text: line.slice(1),
        };
        hunk.lines.push(entry);
        if (entry.type !== "add") oldSeen += 1;
        if (entry.type !== "remove") newSeen += 1;
        index += 1;
    }

    const oldMissing = hunk.oldLines - oldSeen;
    const newMissing = hunk.newLines - newSeen;
    // Editors and models drop empty lines at the end of a hunk. Added back as
    // context, they must be in the text, so a lost change does not fit.
    const isShortOfEmptyLines =
        oldMissing === newMissing &&
        oldMissing > 0 &&
        oldMissing <= maximumLost &&
        hunk.lines.some((line) => line.type !== "context") &&
        !hunk.lines.some((line) => line.noNewlineAtEndOfFile === true) &&
        isSectionEnd(lines, index);
    if (isShortOfEmptyLines) {
        for (let count = 0; count < oldMissing; count += 1) {
            hunk.lines.push({ type: "context", text: "" });
        }
    }

    const isComplete =
        isShortOfEmptyLines || (oldMissing <= 0 && newMissing <= 0);

    const lostCount = isShortOfEmptyLines ? oldMissing : 0;

    return { hunk, next: index, isComplete, lostCount };
}

/** Whether `line` starts with the marker of a context, added or removed line. */
function isHunkLine(line: string): boolean {
    return line.startsWith(" ") || line.startsWith("+") || line.startsWith("-");
}

/** Whether a `---` and `+++` pair that names a file starts at `index`. */
function isFileHeader(lines: readonly string[], index: number): boolean {
    return (
        (lines[index] as string).startsWith("--- ") &&
        lines[index + 1]?.startsWith("+++ ") === true &&
        !isHunkLine(lines[index + 2] ?? "")
    );
}

/** Whether only empty lines come before the end of a file's hunks. */
function isSectionEnd(lines: readonly string[], start: number): boolean {
    let index = start;
    while (lines[index] === "") index += 1;
    const line = lines[index];

    return (
        line === undefined ||
        line.startsWith("@@") ||
        isGitHeader(line) ||
        isLogHeader(line) ||
        isFileHeader(lines, index) ||
        isMailSignature(lines, index)
    );
}

/** The index after the lines of a combined hunk that starts at `start`. */
function skipCombinedHunk(lines: readonly string[], start: number): number {
    let index = start + 1;
    while (index < lines.length) {
        const line = lines[index] as string;
        if (!isHunkLine(line) && !line.startsWith("\\")) break;
        index += 1;
    }

    return index;
}

/** Whether `line` is text that no hunk or hunk header can be. */
function isProse(line: string): boolean {
    return line !== "" && !isHunkLine(line) && !/^[@\\]/u.test(line);
}

/** The index of the next file or hunk header, or the number of lines. */
function findNextHeader(lines: readonly string[], start: number): number {
    let index = start + 1;
    while (index < lines.length) {
        const line = lines[index] as string;
        if (line.startsWith("@@") || isGitHeader(line)) break;
        index += 1;
    }

    return index;
}

/** Whether the line at `index` looks like an added or removed line. */
function isChangedLine(lines: readonly string[], index: number): boolean {
    const line = lines[index] as string;

    return (
        (line.startsWith("+") || line.startsWith("-")) &&
        !isMailSignature(lines, index)
    );
}
