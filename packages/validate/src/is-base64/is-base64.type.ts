export type IsBase64ArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * When `true`, the alphabet uses `-` and `_` instead of `+` and `/`, and
     * the text has no `=` padding.
     *
     * @defaultValue false
     */
    urlSafe?: boolean;
};
