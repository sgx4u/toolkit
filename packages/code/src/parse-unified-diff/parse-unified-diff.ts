import { readUnifiedDiff } from "../utils/unified-diff.util.js";
import type { UnifiedDiffFileType } from "./parse-unified-diff.type.js";

/**
 * Reads the files of a unified diff, including `git diff` output.
 *
 * Each file has `oldPath` and `newPath` (`/dev/null` is no file, `a/` and `b/`
 * are removed, and a quoted git path is unquoted; git diffs written with
 * `diff.noprefix`, `diff.mnemonicPrefix` or `-R` are read too), git headers
 * when they are present, and hunks
 * `{ oldStart, oldLines, newStart, newLines, heading, lines }`. Octal escapes
 * in a quoted path are bytes, decoded as UTF-8; invalid UTF-8 becomes the
 * replacement character. Each line is `{ type, text }` with `type` of
 * `"context"`, `"add"` or `"remove"`. Diff lines split on `\n`. A `\r` stays in
 * `text`, unless every `\n` in the diff is part of `\r\n`, in which case that
 * `\r` is the diff's own line end. A `\ No newline at end of file` marker stays
 * on the line it follows. An omitted hunk count is `1`. A diff that starts with
 * a `@@` line, such as the `patch` of a file in GitHub's API, is one file whose
 * paths are `undefined`. Text that is not a diff returns `[]`.
 *
 * A hunk ends once both sides have at least the lines its header states, so
 * while one side still needs a line, more lines of the other side are read into
 * it. A blank line inside a hunk that still needs lines on both sides is a
 * blank context line. A hunk short by the same number of lines on both sides
 * gets that many empty context lines at its end, up to 1,000 such lines in one
 * diff, when it has an added or removed line, has no
 * `\ No newline at end of file` marker, and only blank lines come before the
 * next section or the end. A broken hunk is cut off where it stops making
 * sense, and reading stops at a hunk header it cannot read. Such a file, and
 * one with `+` or `-` lines right after a complete hunk, has `brokenHunkIndex`.
 * A combined diff of a merge or a conflict cannot be read: its file has
 * `brokenHunkIndex` and no hunks, and the next file is read. A `--- ` line
 * names a file only when a `+++ ` line follows it, so a context diff gives no
 * file.
 *
 * The output of `git log -p` and `git format-patch` is read as its diffs. With
 * a format such as `--format=%B`, a message that starts with `+` or `-` cannot
 * be told from a hunk with a wrong count, so the file before it has
 * `brokenHunkIndex`. In a diff with no `diff --git` line, each
 * `Binary files a and b differ` line is a binary file of its own. An added
 * file has no `oldPath` and a deleted file has no `newPath`. Nothing throws
 * and no input is mutated.
 *
 * @returns The files in the order they appear.
 * @example
 * parseUnifiedDiff("--- first\n+++ second\n@@ -1 +1 @@\n-a\n+b\n")
 * // [{ oldPath: "first", newPath: "second", hunks: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, heading: "", lines: [{ type: "remove", text: "a" }, { type: "add", text: "b" }] }] }]
 * parseUnifiedDiff("not a diff") // []
 * @see {@link formatUnifiedDiff} Writes a unified diff this function can read.
 * @see {@link stringifyUnifiedDiff} Writes the files this function reads.
 * @see {@link getUnifiedDiffRows} Returns the rows of a view of one file.
 * @see {@link applyUnifiedDiff} Applies one file of a unified diff.
 */
export function parseUnifiedDiff(text: string): UnifiedDiffFileType[] {
    return readUnifiedDiff(text);
}
