/** Where and why text stops being XML that `parseXml` reads. */
export type XmlErrorType = {
    /**
     * What is wrong, in the same English words in every runtime. It can hold
     * names taken from the text.
     */
    message: string;
    /** The index of the character in the text. */
    offset: number;
    /** The line, from 1. A line ends at `\n`, `\r\n` or `\r`. */
    line: number;
    /**
     * The column, from 1, counted in UTF-16 code units as string indexes are. A
     * byte order mark is not counted.
     */
    column: number;
};
