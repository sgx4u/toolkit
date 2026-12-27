/** Line endings this function can write. */
export type LineEndingType = "\n" | "\r\n" | "\r";

/** A bare string uses `"\n"`. */
export type NormalizeLineEndingsArgumentsType = {
    /** The text whose line endings are rewritten. */
    text: string;
    /**
     * The line ending written for every `\n`, `\r\n` and `\r`.
     *
     * @defaultValue `"\n"`
     */
    lineEnding?: LineEndingType;
};
