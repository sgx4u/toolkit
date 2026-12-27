import type { TextTableAlignType } from "@sgx4u/string";

export type FormatMarkdownTableArgumentsType = {
    /** The body rows. A shorter row is padded with empty cells. */
    rows: readonly (readonly string[])[];
    /**
     * Column titles. When omitted, an empty header row is written so the
     * result is still a GitHub-flavoured table.
     *
     * @defaultValue an empty header row
     */
    header?: readonly string[];
    /**
     * Alignment of each column. A missing entry is `"left"`.
     *
     * @defaultValue `"left"` for every column
     */
    align?: readonly TextTableAlignType[];
};
