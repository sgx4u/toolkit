export type GetDisplayWidthArgumentsType = {
    /** The text to measure. */
    text: string;
    /**
     * When `true`, each code unit of an ANSI escape counts as width 1.
     *
     * @defaultValue false
     */
    countAnsiEscapeCodes?: boolean;
};
