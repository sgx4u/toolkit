/** Arguments for {@link formatContentDisposition}. */
export type FormatContentDispositionArgumentsType = {
    /** The name the file is saved as. Any characters but control ones. */
    filename?: string;
    /**
     * What the browser does: `attachment` saves, `inline` shows.
     *
     * @defaultValue "attachment"
     */
    type?: string;
};
