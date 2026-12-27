/** A file and the `accept` list to check it against. */
export type MatchesFileAcceptArgumentsType = {
    /** The name of the file, such as `File.name`. */
    name: string;
    /**
     * The media type that was sent for the file, such as `File.type`. Leave it
     * out, or give `""`, when it is not known.
     *
     * @defaultValue `""`
     */
    mimeType?: string;
    /**
     * The list as the `accept` attribute of a file input writes it: extensions
     * with a dot, media types and `image/*` forms, with commas between them.
     */
    accept: string;
};
