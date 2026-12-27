import type { UnifiedDiffFileType } from "../parse-unified-diff/parse-unified-diff.type.js";

/**
 * Whether git states a change of the file itself, which needs no hunk.
 *
 * @example
 * isChangeWithoutLines({ oldPath: "a", newPath: "a", oldMode: "100644", newMode: "100755", hunks: [] }) // true
 */
export function isChangeWithoutLines(file: UnifiedDiffFileType): boolean {
    return [
        file.oldMode,
        file.newMode,
        file.renameFrom,
        file.copyFrom,
        file.isNewFile,
        file.isDeletedFile,
    ].some((value) => value !== undefined);
}
