import type { TextTableAlignType } from "@sgx4u/string";

/** One table of a Markdown document. */
export type MarkdownTableType = {
    /** The cells of the header row. */
    header: string[];
    /** The body rows, each as long as the header. */
    rows: string[][];
    /** The alignment of each column. */
    align: TextTableAlignType[];
};
