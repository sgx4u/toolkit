/** Where and why text stops being JSON. */
export type JsonErrorType = {
    /** What is wrong, in the same English words in every runtime. */
    message: string;
    /** The index of the character in the text; its length when the text ends. */
    offset: number;
    /** The line, from 1. A line ends at `\n`. */
    line: number;
    /**
     * The column, from 1, counted in UTF-16 code units as string indexes are. A
     * byte order mark is not counted.
     */
    column: number;
};
