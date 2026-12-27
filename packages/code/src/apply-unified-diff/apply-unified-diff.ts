import { applyPatch } from "../utils/apply-patch.util.js";
import type {
    ApplyUnifiedDiffArgumentsType,
    ApplyUnifiedDiffResultType,
} from "./apply-unified-diff.type.js";

/**
 * Applies the hunks of one file to `text`.
 *
 * Each hunk is expected at its stated line, moved by as much as the hunk
 * before it was. It is tried there, then at the nearest line where its
 * context and removed lines match exactly, searching outward up to
 * `maxOffset` lines. Hunks apply in order and never overlap. A hunk that only
 * adds lines and states a line past the end of the text fails, unless it is
 * past by no more than the hunk before was moved. Lines end at `\n` only, so
 * a `\r` stays on its line. When every line end of `text` is `\r\n` and no
 * line of the patch ends with `\r`, both an LF and a CRLF patch apply, and
 * the result keeps `\r\n`. This needs a context or removed line with a line
 * break in the patch. Without one, such as in a `contextLines: 0` patch that
 * only changes a last line that has no break, the patch is applied as written
 * and its added lines end with `\n`. The final line break stays as `text` had
 * it, unless the last hunk reaches the end of the text: the result then has
 * none when the last new line has the `\ No newline at end of file` marker,
 * and has one when only the last old line has it. A result made from an empty
 * text ends with `\n` unless marked. An empty or whitespace-only patch is a
 * successful no-op that returns `text` unchanged. A patch of hunks only, with
 * no `---` and `+++` lines, is one file.
 *
 * A patch is never applied in part. A hunk ends once both sides have at least
 * the lines its header states, so while one side still needs a line, more lines
 * of the other side are read into it. `+` or `-` lines right after it that
 * belong to no hunk make the patch fail. A hunk short by the same number of
 * lines on both sides is read as having lost empty context lines at its end, up
 * to 1,000 such lines in one patch, when it has an added or removed line, has
 * no `\ No newline at end of file` marker, and only blank lines come before the
 * next section or the end. The lines are added, so they must be in the text. A
 * string fails at a hunk whose header cannot be read and at any other short
 * hunk. A file with no hunk fails unless git states a mode change, a rename, a
 * copy, or a new or deleted file, so a context diff or a patch of headers only
 * fails. A file object fails at its `brokenHunkIndex` and at a hunk with fewer
 * lines than `oldLines` or `newLines`. A `@@ -0,0` hunk of a patch that names
 * no old file creates a file, so it fails when `text` is not empty, as does an
 * added or deleted empty file. A patch that deletes a file fails when it would
 * leave text. A binary change with no hunk fails. Nothing throws and no input
 * is mutated.
 *
 * @returns `{ applied: true, text }` or `{ applied: false, hunkIndex }`.
 * @example
 * applyUnifiedDiff({ text: "a\nb\n", patch: "--- first\n+++ second\n@@ -1,2 +1,2 @@\n a\n-b\n+c\n" })
 * // { applied: true, text: "a\nc\n" }
 * applyUnifiedDiff({ text: "a\n", patch: "not a diff" })
 * // { applied: false, hunkIndex: 0 }
 * @see {@link revertUnifiedDiff} Takes a patch back.
 * @see {@link applyTextEdits} Replaces passages of a text, without line numbers.
 * @see {@link applyV4aDiff} Applies a V4A diff, which has no line numbers.
 * @see {@link parseUnifiedDiff} Reads the files of a unified diff.
 * @see {@link formatUnifiedDiff} Writes a unified diff this function can apply.
 */
export function applyUnifiedDiff(
    options: ApplyUnifiedDiffArgumentsType,
): ApplyUnifiedDiffResultType {
    return applyPatch({ ...options, isReversed: false });
}
