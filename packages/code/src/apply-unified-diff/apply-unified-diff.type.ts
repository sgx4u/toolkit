import type { UnifiedDiffFileType } from "../parse-unified-diff/parse-unified-diff.type.js";

export type ApplyUnifiedDiffArgumentsType = {
    /** Text the hunks are applied to. */
    text: string;
    /**
     * Unified diff of one file, as text or as one file from
     * {@link parseUnifiedDiff}. A string with several files is a failure.
     */
    patch: string | UnifiedDiffFileType;
    /**
     * How far a hunk may search for its context from where it is expected:
     * its stated line, moved by as much as the hunk before it was. A fraction
     * is cut to a whole number, and a negative number or `NaN` counts as `0`.
     * When omitted, the whole text is searched.
     *
     * @defaultValue `Number.POSITIVE_INFINITY`
     */
    maxOffset?: number;
};

/** Result of {@link applyUnifiedDiff}. */
export type ApplyUnifiedDiffResultType =
    | {
          /** `true` when every hunk was applied. */
          applied: true;
          /** Text after the hunks. */
          text: string;
      }
    | {
          /**
           * `false` when the patch cannot be applied: a hunk does not fit,
           * the patch cannot be read completely, a string holds several files,
           * the change is binary or has no hunk and no file change, or an
           * added or deleted file does not match the text.
           */
          applied: false;
          /**
           * Index of the first hunk that does not fit or cannot be read, and
           * `0` when the failure belongs to no single hunk.
           */
          hunkIndex: number;
      };
