/** How a column is padded. */
export type TextTableAlignType = "left" | "right" | "center";

export type FormatTextTableArgumentsType = {
    /** The body rows. A shorter row is padded with empty cells. */
    rows: readonly (readonly string[])[];
    /**
     * Column titles. When given, a line of `-` as wide as each column
     * follows the header.
     */
    header?: readonly string[];
    /**
     * Alignment of each column. A missing entry is `"left"`.
     *
     * @defaultValue `"left"` for every column
     */
    align?: readonly TextTableAlignType[];
};
