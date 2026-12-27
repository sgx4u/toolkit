export type MatchesGlobArgumentsType = {
    /** Path to test. `/` is the only separator. */
    path: string;
    /**
     * One glob, or a list of globs applied in order. A glob that starts
     * with `!` takes paths away.
     */
    pattern: string | readonly string[];
    /**
     * When `true`, `*` and `**` may match a segment that starts with `.`. They
     * never match a `.` or `..` segment.
     *
     * @defaultValue false
     */
    dot?: boolean;
    /**
     * When `true`, letters are compared without case.
     *
     * @defaultValue false
     */
    ignoreCase?: boolean;
};
