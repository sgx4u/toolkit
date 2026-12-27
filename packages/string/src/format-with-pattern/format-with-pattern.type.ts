export type FormatWithPatternArgumentsType = {
    /** The text to format, such as digits as a user types them. */
    text: string;
    /**
     * The shape of the result. `#` is a place for a digit, `A` for a
     * letter and `*` for either. Every other character is written as it is,
     * and `\` before `#`, `A`, `*` or `\` makes it one of those.
     */
    pattern: string;
};
