export type WrapTextArgumentsType = {
    /** The text to wrap. */
    text: string;
    /**
     * The maximum display width of a line, including `indent`. `NaN` and a
     * negative width are `0`, and a fraction is cut to a whole number. When
     * `indent` takes the whole width, each line still gets one column of
     * text.
     */
    maximumWidth: number;
    /**
     * Split a word that is wider than the line. A single grapheme is never
     * split.
     *
     * @defaultValue true
     */
    breakLongWords?: boolean;
    /**
     * Separator between wrapped lines.
     *
     * @defaultValue `"\n"`
     */
    newline?: string;
    /**
     * Prefix on every line, including the first.
     *
     * @defaultValue `""`
     */
    indent?: string;
};
