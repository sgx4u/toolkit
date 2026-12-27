/** One line of a unified-diff hunk. */
export type UnifiedDiffLineType = {
    /** Whether the line is unchanged, added or removed. */
    type: "context" | "add" | "remove";
    /** Line text without the leading marker and without the line break. */
    text: string;
    /**
     * `true` when the diff marked this line with
     * `\ No newline at end of file`.
     */
    noNewlineAtEndOfFile?: boolean;
};

/** One `@@` hunk of a unified diff. */
export type UnifiedDiffHunkType = {
    /** First line of the hunk in the old file. With `oldLines: 0` it is the line before the hunk, `0` at the top of the file. */
    oldStart: number;
    /** Line count of the old side. An omitted count is `1`. */
    oldLines: number;
    /** First line of the hunk in the new file. With `newLines: 0` it is the line before the hunk, `0` at the top of the file. */
    newStart: number;
    /** Line count of the new side. An omitted count is `1`. */
    newLines: number;
    /** Text after the closing `@@`, often a function name. */
    heading: string;
    /** Hunk lines in order. */
    lines: UnifiedDiffLineType[];
};

/** One file of a unified diff. */
export type UnifiedDiffFileType = {
    /**
     * Old path without its `a/` or other git prefix. `undefined` when the old
     * side is `/dev/null` or the diff names no file.
     */
    oldPath: string | undefined;
    /**
     * New path without its `b/` or other git prefix. `undefined` when the new
     * side is `/dev/null` or the diff names no file.
     */
    newPath: string | undefined;
    /** Mode from `old mode` or a `deleted file mode` line. */
    oldMode?: string;
    /** Mode from `new mode` or a `new file mode` line. */
    newMode?: string;
    /** `true` when the diff has `new file mode`. */
    isNewFile?: boolean;
    /** `true` when the diff has `deleted file mode`. */
    isDeletedFile?: boolean;
    /** Path from `rename from`. */
    renameFrom?: string;
    /** Path from `rename to`. */
    renameTo?: string;
    /** Path from `copy from`. */
    copyFrom?: string;
    /** Path from `copy to`. */
    copyTo?: string;
    /** `true` when the diff marks the file as binary. */
    isBinary?: boolean;
    /**
     * Set when the file is not read completely: the index of the first hunk
     * that cannot be read or that leaves changed lines behind. Such a file
     * cannot be applied.
     */
    brokenHunkIndex?: number;
    /** Hunks of this file, in order. */
    hunks: UnifiedDiffHunkType[];
};
