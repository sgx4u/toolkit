/** One date or range found inside a larger piece of text. */
export type FoundDateType = {
    /** The words of the date, as written in the text. */
    text: string;
    /** Where the words start in the text. */
    index: number;
    /** The date, or the start of the range. */
    start: Date;
    /** The end of a range, which is not part of it. Left out for a single date. */
    end?: Date;
};
