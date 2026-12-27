export type ToFilenameArgumentsType = {
    /**
     * The file name to clean. This should be a base name, not a path.
     */
    text: string;
    /**
     * Text written in place of a run of reserved or control characters.
     *
     * Reserved and control characters inside the replacement are removed
     * so the result stays one safe segment. When that leaves the
     * replacement empty, those characters are deleted.
     *
     * @defaultValue `"-"`
     */
    replacement?: string;
    /**
     * Maximum size of the result in UTF-8 bytes, the limit of most file
     * systems.
     *
     * The cut falls between graphemes, and the last extension is kept when
     * it fits. `NaN` and a value below 1 become `1`, so the empty-name
     * placeholder `_` can fit. A fraction is cut to a whole number.
     *
     * @defaultValue 255
     */
    maximumBytes?: number;
};
