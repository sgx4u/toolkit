export type EscapeSqlLikeArgumentsType = {
    /** Text to place inside a `LIKE` pattern. */
    text: string;
    /**
     * Escape character written before `%`, `_`, `[` and itself. A value
     * that is not exactly one character is treated as `"\\"`.
     *
     * @defaultValue `"\\"`
     */
    escapeCharacter?: string;
};
