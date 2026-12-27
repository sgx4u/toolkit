export type GetUniqueNameArgumentsType = {
    /** The name to keep or to number. */
    name: string;
    /** Names that are already used. The list is not changed. */
    taken: readonly string[];
    /**
     * When `true`, a suffix is inserted before the last extension, so
     * `"photo.png"` becomes `"photo (2).png"`.
     *
     * @defaultValue false
     */
    keepExtension?: boolean;
    /**
     * The numbered suffix. `{n}` is replaced with the number. A text without
     * `{n}` has no place for one, and the default is used.
     *
     * `" ({n})"` gives `"Report (2)"`. `"-{n}"` gives `"report-2"`.
     *
     * @defaultValue `" ({n})"`
     */
    suffix?: string;
    /**
     * Compare names without regard to case.
     *
     * @defaultValue false
     */
    ignoreCase?: boolean;
};
