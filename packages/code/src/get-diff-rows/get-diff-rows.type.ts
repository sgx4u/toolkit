import type { DiffTextPartType } from "../diff-text/diff-text.type.js";

/** One line of one text, as a row shows it. */
export type DiffRowSideType = {
    /** Number of the line in its text, counted from `1`. */
    lineNumber: number;
    /**
     * The line without its line break, cut into runs. The texts join to the
     * line, and an empty line has no part. The `first` side holds `equal` and
     * `delete` parts, and the `second` side `equal` and `insert` parts.
     */
    parts: DiffTextPartType[];
};

/**
 * One row of a diff view. An `equal` or `change` row has both sides, a
 * `delete` row only `first` and an `insert` row only `second`.
 */
export type DiffRowType =
    | {
          /** The line is the same, or one line replaced another. */
          type: "equal" | "change";
          /** The line of the first text. */
          first: DiffRowSideType;
          /** The line of the second text. */
          second: DiffRowSideType;
      }
    | {
          /** The line is only in the first text. */
          type: "delete";
          /** The removed line. */
          first: DiffRowSideType;
          second?: undefined;
      }
    | {
          /** The line is only in the second text. */
          type: "insert";
          first?: undefined;
          /** The added line. */
          second: DiffRowSideType;
      };

export type GetDiffRowsArgumentsType = {
    /** The text on the left of the view. */
    first: string;
    /** The text on the right of the view. */
    second: string;
    /**
     * Keeps only the changed rows and this many equal rows on each side of
     * them. The line numbers show where rows are left out. A fraction is cut
     * to a whole number, and a negative number or `NaN` counts as `0`. When
     * omitted, every row is kept.
     */
    contextLines?: number;
    /**
     * Compares lines without their whitespace, like `git diff -w`, so lines
     * that differ only in it make an `equal` row. Each side of such a row has
     * its own text, so the two may differ. Whitespace is every character `\s`
     * matches, such as a space, a tab or a no-break space. An added or removed
     * blank line that replaces no line is still an `insert` or `delete` row,
     * and the parts of a `change` row mark changed whitespace too.
     *
     * @defaultValue `false`
     */
    ignoreWhitespace?: boolean;
};
