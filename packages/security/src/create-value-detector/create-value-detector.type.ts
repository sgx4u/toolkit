export type CreateValueDetectorArgumentsType = {
    /**
     * Name of the kind, used in placeholders and findings, such as `"name"`
     * for `[NAME_1]`.
     */
    kind: string;
    /**
     * The values to find. White space at the ends does not count, and a value
     * that is empty or only white space is skipped.
     */
    values: readonly string[];
    /**
     * Whether capital and small letters differ. Set it for secrets.
     *
     * @defaultValue `false`
     */
    isCaseSensitive?: boolean;
};
