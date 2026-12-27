export type LinkifyTextArgumentsType = {
    /** The plain text, as a user typed it. */
    text: string;

    /**
     * The `target` of every link, such as `"_blank"`. With it, `rel` also
     * holds `noopener noreferrer`.
     *
     * @defaultValue no `target`
     */
    target?: string;

    /**
     * The `rel` of every link, such as `"nofollow ugc"`.
     *
     * @defaultValue no `rel`, or `noopener noreferrer` with a `target`
     */
    rel?: string;
};
