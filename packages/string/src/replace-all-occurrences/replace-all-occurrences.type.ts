export type ReplaceAllOccurrencesArgumentsType = {
    /** Text to edit. */
    text: string;
    /**
     * A string is a literal match. A `RegExp` is copied with the global flag.
     * An empty string matches nothing.
     */
    pattern: string | RegExp;
    /** Literal replacement. `$` is not a token. */
    replacement: string;
};
